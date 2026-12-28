import {
  DeliveryStatus,
  Order,
  OrderItemType,
  OrderStatus,
  PaymentStatus,
  RecipientSnapshot,
} from '../../domain/entities/order.entity';

export interface OrderItemComponentOutput {
  id: string;
  sourceProductId: string;
  productNameSnapshot: string;
  unitPriceAmount: number;
  currency: string;
  quantity: number;
}

export interface OrderItemOutput {
  id: string;
  itemType: OrderItemType;
  sourceReadyGiftId: string | null;
  sourceCustomGiftId: string | null;
  titleSnapshot: string;
  unitPriceAmount: number;
  currency: string;
  quantity: number;
  lineTotalAmount: number;
  letterTemplateId: string | null;
  letterTitleSnapshot: string | null;
  letterBodySnapshot: string | null;
  customMessage: string | null;
  components: OrderItemComponentOutput[];
}

export interface OrderPaymentOutput {
  id: string;
  methodDescription: string;
  externalReference: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  confirmedByAdminId: string | null;
  confirmedAt: Date | null;
  notes: string | null;
}

export interface OrderOutput {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  deliveryStatus: DeliveryStatus;
  scheduledDeliveryDate: string;
  deliveredAt: Date | null;
  deliveryLocation: RecipientSnapshot;
  totalAmount: number;
  currency: string;
  items: OrderItemOutput[];
  payment: OrderPaymentOutput;
  placedAt: Date;
  updatedAt: Date;
}

export function toOrderOutput(order: Order): OrderOutput {
  const payment = order.paymentRecord;
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    status: order.status,
    deliveryStatus: order.deliveryStatus,
    scheduledDeliveryDate: order.scheduledDeliveryDateIso,
    deliveredAt: order.deliveredAt,
    deliveryLocation: order.recipientSnapshot,
    totalAmount: order.totalAmount.amount,
    currency: order.totalAmount.currency,
    items: order.items.map((item) => ({
      id: item.id,
      itemType: item.itemType,
      sourceReadyGiftId: item.sourceReadyGiftId,
      sourceCustomGiftId: item.sourceCustomGiftId,
      titleSnapshot: item.titleSnapshot,
      unitPriceAmount: item.unitPrice.amount,
      currency: item.unitPrice.currency,
      quantity: item.quantity.value,
      lineTotalAmount: item.lineTotalAmount,
      letterTemplateId: item.letterTemplateId,
      letterTitleSnapshot: item.letterTitleSnapshot,
      letterBodySnapshot: item.letterBodySnapshot,
      customMessage: item.customMessage,
      components: item.components.map((component) => ({
        id: component.id,
        sourceProductId: component.sourceProductId,
        productNameSnapshot: component.productNameSnapshot,
        unitPriceAmount: component.unitPrice.amount,
        currency: component.unitPrice.currency,
        quantity: component.quantity.value,
      })),
    })),
    payment: {
      id: payment.id,
      methodDescription: payment.methodDescription,
      externalReference: payment.externalReference,
      amount: payment.amount.amount,
      currency: payment.amount.currency,
      status: payment.status,
      confirmedByAdminId: payment.confirmedByAdminId,
      confirmedAt: payment.confirmedAt,
      notes: payment.notes,
    },
    placedAt: order.placedAt,
    updatedAt: order.updatedAt,
  };
}
