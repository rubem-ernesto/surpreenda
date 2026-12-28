import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { Money } from '../../../../shared/domain/value-objects/money.vo';
import { Quantity } from '../../../../shared/domain/value-objects/quantity.vo';

export enum OrderStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
}

export enum DeliveryStatus {
  NOT_DELIVERED = 'NOT_DELIVERED',
  DELIVERED = 'DELIVERED',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  REJECTED = 'REJECTED',
}

export type OrderItemType = 'PRODUCT' | 'READY_GIFT' | 'CUSTOM_GIFT';

export interface RecipientSnapshot {
  sourceRecipientId: string | null;
  fullName: string;
  phone: string;
  addressLine: string;
  municipality: string;
  province: string;
  deliveryNotes: string | null;
}

export interface OrderItemComponentProps {
  id: string;
  sourceProductId: string;
  productNameSnapshot: string;
  unitPrice: Money;
  quantity: Quantity;
}

export interface OrderItemProps {
  id: string;
  itemType: OrderItemType;
  sourceReadyGiftId: string | null;
  sourceCustomGiftId: string | null;
  titleSnapshot: string;
  unitPrice: Money;
  quantity: Quantity;
  lineTotalAmount: number;
  letterTemplateId: string | null;
  letterTitleSnapshot: string | null;
  letterBodySnapshot: string | null;
  customMessage: string | null;
  components: OrderItemComponentProps[];
}

export interface PaymentRecordProps {
  id: string;
  methodDescription: string;
  externalReference: string | null;
  amount: Money;
  status: PaymentStatus;
  confirmedByAdminId: string | null;
  confirmedAt: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderProps {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  deliveryStatus: DeliveryStatus;
  scheduledDeliveryDate: Date;
  deliveredAt: Date | null;
  recipientSnapshot: RecipientSnapshot;
  totalAmount: Money;
  items: OrderItemProps[];
  paymentRecord: PaymentRecordProps;
  placedAt: Date;
  updatedAt: Date;
}

export class Order {
  private constructor(private readonly props: OrderProps) {}

  public static createNew(params: {
    id: string;
    orderNumber: string;
    userId: string;
    scheduledDeliveryDate: Date;
    recipientSnapshot: RecipientSnapshot;
    paymentRecordId: string;
    paymentMethodDescription?: string;
    items: Array<{
      id: string;
      itemType: OrderItemType;
      sourceReadyGiftId?: string | null;
      sourceCustomGiftId?: string | null;
      titleSnapshot: string;
      unitPriceAmount: number;
      currency: string;
      quantity: number;
      letterTemplateId?: string | null;
      letterTitleSnapshot?: string | null;
      letterBodySnapshot?: string | null;
      customMessage?: string | null;
      components: Array<{
        id: string;
        sourceProductId: string;
        productNameSnapshot: string;
        unitPriceAmount: number;
        currency: string;
        quantity: number;
      }>;
    }>;
    now: Date;
  }): Order {
    if (!params.items || params.items.length === 0) {
      throw new ValidationDomainException(
        'Cannot place an order without items.',
        'EMPTY_ORDER',
      );
    }

    let orderCurrency: string | null = null;
    let totalAmount = 0;

    const orderItems: OrderItemProps[] = params.items.map((item) => {
      const unitPrice = Money.positive(item.unitPriceAmount, item.currency);
      const quantity = Quantity.create(item.quantity);
      const lineTotalAmount = unitPrice.amount * quantity.value;

      if (orderCurrency === null) {
        orderCurrency = unitPrice.currency;
      } else if (unitPrice.currency !== orderCurrency) {
        throw new ValidationDomainException(
          'All order items must use the same currency.',
          'MIXED_ORDER_CURRENCY',
        );
      }

      if (!item.components || item.components.length === 0) {
        throw new ValidationDomainException(
          'Each order item must snapshot its product components.',
          'EMPTY_ORDER_ITEM_COMPONENTS',
        );
      }

      totalAmount += lineTotalAmount;

      return {
        id: item.id,
        itemType: item.itemType,
        sourceReadyGiftId: item.sourceReadyGiftId ?? null,
        sourceCustomGiftId: item.sourceCustomGiftId ?? null,
        titleSnapshot: item.titleSnapshot.trim(),
        unitPrice,
        quantity,
        lineTotalAmount,
        letterTemplateId: item.letterTemplateId ?? null,
        letterTitleSnapshot: item.letterTitleSnapshot ?? null,
        letterBodySnapshot: item.letterBodySnapshot ?? null,
        customMessage: item.customMessage ?? null,
        components: item.components.map((component) => ({
          id: component.id,
          sourceProductId: component.sourceProductId,
          productNameSnapshot: component.productNameSnapshot.trim(),
          unitPrice: Money.positive(component.unitPriceAmount, component.currency),
          quantity: Quantity.create(component.quantity),
        })),
      };
    });

    const total = Money.positive(totalAmount, orderCurrency ?? 'AOA');
    const methodDescription =
      params.paymentMethodDescription?.trim() || 'External manual payment';

    return new Order({
      id: params.id,
      orderNumber: params.orderNumber,
      userId: params.userId,
      status: OrderStatus.PENDING,
      deliveryStatus: DeliveryStatus.NOT_DELIVERED,
      scheduledDeliveryDate: params.scheduledDeliveryDate,
      deliveredAt: null,
      recipientSnapshot: params.recipientSnapshot,
      totalAmount: total,
      items: orderItems,
      paymentRecord: {
        id: params.paymentRecordId,
        methodDescription,
        externalReference: null,
        amount: total,
        status: PaymentStatus.PENDING,
        confirmedByAdminId: null,
        confirmedAt: null,
        notes: null,
        createdAt: params.now,
        updatedAt: params.now,
      },
      placedAt: params.now,
      updatedAt: params.now,
    });
  }

  public static rehydrate(props: OrderProps): Order {
    return new Order(props);
  }

  public updateDeliveryStatus(status: DeliveryStatus, now: Date): void {
    if (
      status === DeliveryStatus.DELIVERED &&
      this.props.status === OrderStatus.CANCELLED
    ) {
      throw new ValidationDomainException(
        'Cannot mark a cancelled order as delivered.',
        'CANCELLED_ORDER_CANNOT_BE_DELIVERED',
      );
    }

    this.props.deliveryStatus = status;
    this.props.deliveredAt = status === DeliveryStatus.DELIVERED ? now : null;
    this.props.updatedAt = now;
  }

  public recordPaymentDecision(params: {
    status: PaymentStatus.CONFIRMED | PaymentStatus.REJECTED;
    adminId: string;
    externalReference?: string | null;
    notes?: string | null;
    now: Date;
  }): void {
    if (this.props.status === OrderStatus.CANCELLED) {
      throw new ValidationDomainException(
        'Cannot update payment on a cancelled order.',
        'CANCELLED_ORDER_PAYMENT_LOCKED',
      );
    }

    this.props.paymentRecord.status = params.status;
    this.props.paymentRecord.confirmedByAdminId = params.adminId;
    this.props.paymentRecord.confirmedAt = params.now;
    if (params.externalReference !== undefined) {
      this.props.paymentRecord.externalReference =
        params.externalReference?.trim() || null;
    }
    if (params.notes !== undefined) {
      this.props.paymentRecord.notes = params.notes?.trim() || null;
    }
    this.props.paymentRecord.updatedAt = params.now;

    if (
      params.status === PaymentStatus.CONFIRMED &&
      this.props.status === OrderStatus.PENDING
    ) {
      this.props.status = OrderStatus.CONFIRMED;
    }

    this.props.updatedAt = params.now;
  }

  public updateStatus(status: OrderStatus, now: Date): void {
    if (
      status === OrderStatus.CANCELLED &&
      this.props.deliveryStatus === DeliveryStatus.DELIVERED
    ) {
      throw new ValidationDomainException(
        'Cannot cancel an order that has already been delivered.',
        'DELIVERED_ORDER_CANNOT_BE_CANCELLED',
      );
    }

    this.props.status = status;
    this.props.updatedAt = now;
  }

  public cancelByCustomer(now: Date): void {
    if (this.props.status === OrderStatus.CANCELLED) {
      throw new ValidationDomainException(
        'Order is already cancelled.',
        'ORDER_ALREADY_CANCELLED',
      );
    }

    if (this.props.deliveryStatus === DeliveryStatus.DELIVERED) {
      throw new ValidationDomainException(
        'Cannot cancel an order that has already been delivered.',
        'DELIVERED_ORDER_CANNOT_BE_CANCELLED',
      );
    }

    if (this.props.status !== OrderStatus.PENDING) {
      throw new ValidationDomainException(
        'Only pending orders can be cancelled by the customer.',
        'CONFIRMED_ORDER_CANNOT_BE_CANCELLED_BY_CUSTOMER',
      );
    }

    this.props.status = OrderStatus.CANCELLED;
    this.props.updatedAt = now;
  }

  public get id(): string {
    return this.props.id;
  }

  public get orderNumber(): string {
    return this.props.orderNumber;
  }

  public get userId(): string {
    return this.props.userId;
  }

  public get status(): OrderStatus {
    return this.props.status;
  }

  public get deliveryStatus(): DeliveryStatus {
    return this.props.deliveryStatus;
  }

  public get scheduledDeliveryDate(): Date {
    return this.props.scheduledDeliveryDate;
  }

  public get scheduledDeliveryDateIso(): string {
    return this.props.scheduledDeliveryDate.toISOString().slice(0, 10);
  }

  public get deliveredAt(): Date | null {
    return this.props.deliveredAt;
  }

  public get recipientSnapshot(): RecipientSnapshot {
    return { ...this.props.recipientSnapshot };
  }

  public get totalAmount(): Money {
    return this.props.totalAmount;
  }

  public get items(): OrderItemProps[] {
    return [...this.props.items];
  }

  public get paymentRecord(): PaymentRecordProps {
    return { ...this.props.paymentRecord };
  }

  public get placedAt(): Date {
    return this.props.placedAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
