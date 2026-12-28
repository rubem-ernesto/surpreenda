import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { Quantity } from '../../../../shared/domain/value-objects/quantity.vo';

export interface CustomGiftItemProps {
  productId: string;
  quantity: Quantity;
}

export interface CustomGiftProps {
  id: string;
  userId: string;
  name: string | null;
  items: CustomGiftItemProps[];
  createdAt: Date;
  updatedAt: Date;
}

export class CustomGift {
  private constructor(private readonly props: CustomGiftProps) {}

  public static createNew(params: {
    id: string;
    userId: string;
    name?: string | null;
    items: Array<{ productId: string; quantity: number }>;
    now: Date;
  }): CustomGift {
    return new CustomGift({
      id: params.id,
      userId: params.userId,
      name: CustomGift.normalizeName(params.name),
      items: CustomGift.validateItems(params.items),
      createdAt: params.now,
      updatedAt: params.now,
    });
  }

  public static rehydrate(props: CustomGiftProps): CustomGift {
    return new CustomGift(props);
  }

  public updateComposition(params: {
    name?: string | null;
    items: Array<{ productId: string; quantity: number }>;
    now: Date;
  }): void {
    if (params.name !== undefined) {
      this.props.name = CustomGift.normalizeName(params.name);
    }
    this.props.items = CustomGift.validateItems(params.items);
    this.props.updatedAt = params.now;
  }

  private static normalizeName(raw?: string | null): string | null {
    const trimmed = raw?.trim() || null;
    if (trimmed !== null && (trimmed.length < 2 || trimmed.length > 120)) {
      throw new ValidationDomainException(
        'CustomGift name must be between 2 and 120 characters.',
        'INVALID_CUSTOM_GIFT_NAME',
      );
    }
    return trimmed;
  }

  private static validateItems(
    items: Array<{ productId: string; quantity: number }>,
  ): CustomGiftItemProps[] {
    if (!items || items.length === 0) {
      throw new ValidationDomainException(
        'CustomGift must contain at least one product.',
        'EMPTY_CUSTOM_GIFT',
      );
    }

    const seen = new Set<string>();
    const validated: CustomGiftItemProps[] = [];

    for (const item of items) {
      if (seen.has(item.productId)) {
        throw new ValidationDomainException(
          `Duplicate product (${item.productId}) is not allowed in the same CustomGift.`,
          'DUPLICATE_CUSTOM_GIFT_PRODUCT',
        );
      }
      seen.add(item.productId);
      validated.push({
        productId: item.productId,
        quantity: Quantity.create(item.quantity),
      });
    }

    return validated;
  }

  public get id(): string {
    return this.props.id;
  }

  public get userId(): string {
    return this.props.userId;
  }

  public get name(): string | null {
    return this.props.name;
  }

  public get items(): CustomGiftItemProps[] {
    return [...this.props.items];
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
