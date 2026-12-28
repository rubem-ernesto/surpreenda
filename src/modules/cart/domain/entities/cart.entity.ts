import {
  EntityNotFoundDomainException,
  ValidationDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { Quantity } from '../../../../shared/domain/value-objects/quantity.vo';

export enum CartItemType {
  PRODUCT = 'PRODUCT',
  READY_GIFT = 'READY_GIFT',
  CUSTOM_GIFT = 'CUSTOM_GIFT',
}

export interface CartItemProps {
  id: string;
  itemType: CartItemType;
  productId?: string | null;
  readyGiftId: string | null;
  customGiftId: string | null;
  quantity: Quantity;
  letterTemplateId: string | null;
  customMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CartProps {
  id: string;
  userId: string;
  items: CartItemProps[];
  createdAt: Date;
  updatedAt: Date;
}

export class Cart {
  private constructor(private readonly props: CartProps) {}

  public static createEmpty(params: {
    id: string;
    userId: string;
    now: Date;
  }): Cart {
    return new Cart({
      id: params.id,
      userId: params.userId,
      items: [],
      createdAt: params.now,
      updatedAt: params.now,
    });
  }

  public static rehydrate(props: CartProps): Cart {
    return new Cart(props);
  }

  public addProductItem(params: {
    itemId: string;
    productId: string;
    quantity: number;
    now: Date;
  }): void {
    const quantity = Quantity.create(params.quantity);
    const existing = this.props.items.find(
      (item) => item.itemType === CartItemType.PRODUCT && item.productId === params.productId,
    );
    if (existing) {
      existing.quantity = Quantity.create(existing.quantity.value + quantity.value);
      existing.updatedAt = params.now;
    } else {
      this.props.items.push({
        id: params.itemId, itemType: CartItemType.PRODUCT, productId: params.productId,
        readyGiftId: null, customGiftId: null, quantity, letterTemplateId: null,
        customMessage: null, createdAt: params.now, updatedAt: params.now,
      });
    }
    this.props.updatedAt = params.now;
  }

  public addReadyGiftItem(params: {
    itemId: string;
    readyGiftId: string;
    quantity: number;
    letterTemplateId?: string | null;
    customMessage?: string | null;
    now: Date;
  }): void {
    const qty = Quantity.create(params.quantity);
    const letterTemplateId = params.letterTemplateId ?? null;
    const customMessage = Cart.normalizeMessage(params.customMessage);

    const existing = this.props.items.find(
      (item) =>
        item.itemType === CartItemType.READY_GIFT &&
        item.readyGiftId === params.readyGiftId &&
        item.letterTemplateId === letterTemplateId &&
        item.customMessage === customMessage,
    );

    if (existing) {
      existing.quantity = Quantity.create(existing.quantity.value + qty.value);
      existing.updatedAt = params.now;
    } else {
      this.props.items.push({
        id: params.itemId,
        itemType: CartItemType.READY_GIFT,
        readyGiftId: params.readyGiftId,
        customGiftId: null,
        quantity: qty,
        letterTemplateId,
        customMessage,
        createdAt: params.now,
        updatedAt: params.now,
      });
    }

    this.props.updatedAt = params.now;
  }

  public addCustomGiftItem(params: {
    itemId: string;
    customGiftId: string;
    quantity: number;
    letterTemplateId?: string | null;
    customMessage?: string | null;
    now: Date;
  }): void {
    const qty = Quantity.create(params.quantity);
    const customMessage = Cart.normalizeMessage(params.customMessage);

    this.props.items.push({
      id: params.itemId,
      itemType: CartItemType.CUSTOM_GIFT,
      readyGiftId: null,
      customGiftId: params.customGiftId,
      quantity: qty,
      letterTemplateId: params.letterTemplateId ?? null,
      customMessage,
      createdAt: params.now,
      updatedAt: params.now,
    });

    this.props.updatedAt = params.now;
  }

  public getItemOrThrow(itemId: string): CartItemProps {
    const item = this.props.items.find((entry) => entry.id === itemId);
    if (!item) {
      throw new EntityNotFoundDomainException('CartItem', itemId);
    }
    return item;
  }

  public updateItem(params: {
    itemId: string;
    quantity?: number;
    letterTemplateId?: string | null;
    customMessage?: string | null;
    now: Date;
  }): void {
    const item = this.getItemOrThrow(params.itemId);

    if (params.quantity !== undefined) {
      item.quantity = Quantity.create(params.quantity);
    }
    if (params.letterTemplateId !== undefined) {
      item.letterTemplateId = params.letterTemplateId;
    }
    if (params.customMessage !== undefined) {
      item.customMessage = Cart.normalizeMessage(params.customMessage);
    }

    item.updatedAt = params.now;
    this.props.updatedAt = params.now;
  }

  public removeItem(itemId: string, now: Date): CartItemProps {
    const index = this.props.items.findIndex((entry) => entry.id === itemId);
    if (index === -1) {
      throw new EntityNotFoundDomainException('CartItem', itemId);
    }
    const [removed] = this.props.items.splice(index, 1);
    this.props.updatedAt = now;
    return removed;
  }

  public clear(now: Date): CartItemProps[] {
    const removed = [...this.props.items];
    this.props.items = [];
    this.props.updatedAt = now;
    return removed;
  }

  private static normalizeMessage(raw?: string | null): string | null {
    const message = raw?.trim() || null;
    if (message !== null && message.length > 1000) {
      throw new ValidationDomainException(
        'Custom dedication message cannot exceed 1000 characters.',
        'INVALID_CUSTOM_MESSAGE',
      );
    }
    return message;
  }

  public get id(): string {
    return this.props.id;
  }

  public get userId(): string {
    return this.props.userId;
  }

  public get items(): CartItemProps[] {
    return [...this.props.items];
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
