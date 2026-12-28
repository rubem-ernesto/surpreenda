import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { Money } from '../../../../shared/domain/value-objects/money.vo';
import { Quantity } from '../../../../shared/domain/value-objects/quantity.vo';
import { Slug } from '../../../../shared/domain/value-objects/slug.vo';

export enum ReadyGiftStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export interface ReadyGiftItemProps {
  productId: string;
  quantity: Quantity;
}

export interface ReadyGiftProps {
  id: string;
  name: string;
  slug: Slug;
  description: string;
  price: Money;
  coverImagePublicId: string | null;
  coverImageUrl: string;
  status: ReadyGiftStatus;
  items: ReadyGiftItemProps[];
  createdAt: Date;
  updatedAt: Date;
}

export class ReadyGift {
  private constructor(private readonly props: ReadyGiftProps) {}

  public static createNew(params: {
    id: string;
    name: string;
    description: string;
    priceAmount: number;
    priceCurrency?: string;
    coverImagePublicId?: string | null;
    coverImageUrl: string;
    status?: ReadyGiftStatus;
    items: Array<{ productId: string; quantity: number }>;
    now: Date;
  }): ReadyGift {
    const name = params.name.trim();
    if (name.length < 2 || name.length > 150) {
      throw new ValidationDomainException(
        'ReadyGift name must be between 2 and 150 characters.',
        'INVALID_READY_GIFT_NAME',
      );
    }

    const description = params.description.trim();
    if (description.length < 5 || description.length > 2000) {
      throw new ValidationDomainException(
        'ReadyGift description must be between 5 and 2000 characters.',
        'INVALID_READY_GIFT_DESCRIPTION',
      );
    }

    const coverImageUrl = params.coverImageUrl.trim();
    if (!coverImageUrl) {
      throw new ValidationDomainException(
        'ReadyGift must have its own cover image URL representing the full composition.',
        'MISSING_READY_GIFT_COVER_IMAGE',
      );
    }

    const normalizedItems = ReadyGift.validateItems(params.items);
    const price = Money.positive(params.priceAmount, params.priceCurrency ?? 'AOA');
    const status = params.status ?? ReadyGiftStatus.DRAFT;

    if (status === ReadyGiftStatus.PUBLISHED && normalizedItems.length === 0) {
      throw new ValidationDomainException(
        'Cannot publish a ReadyGift without products.',
        'EMPTY_READY_GIFT',
      );
    }

    return new ReadyGift({
      id: params.id,
      name,
      slug: Slug.fromText(name),
      description,
      price,
      coverImagePublicId: params.coverImagePublicId?.trim() || null,
      coverImageUrl,
      status,
      items: normalizedItems,
      createdAt: params.now,
      updatedAt: params.now,
    });
  }

  public static rehydrate(props: ReadyGiftProps): ReadyGift {
    return new ReadyGift(props);
  }

  public update(params: {
    name?: string;
    description?: string;
    priceAmount?: number;
    priceCurrency?: string;
    coverImagePublicId?: string | null;
    coverImageUrl?: string;
    status?: ReadyGiftStatus;
    items?: Array<{ productId: string; quantity: number }>;
    now: Date;
  }): void {
    if (params.name !== undefined) {
      const name = params.name.trim();
      if (name.length < 2 || name.length > 150) {
        throw new ValidationDomainException(
          'ReadyGift name must be between 2 and 150 characters.',
          'INVALID_READY_GIFT_NAME',
        );
      }
      this.props.name = name;
      this.props.slug = Slug.fromText(name);
    }

    if (params.description !== undefined) {
      const description = params.description.trim();
      if (description.length < 5 || description.length > 2000) {
        throw new ValidationDomainException(
          'ReadyGift description must be between 5 and 2000 characters.',
          'INVALID_READY_GIFT_DESCRIPTION',
        );
      }
      this.props.description = description;
    }

    if (params.priceAmount !== undefined || params.priceCurrency !== undefined) {
      this.props.price = Money.positive(
        params.priceAmount ?? this.props.price.amount,
        params.priceCurrency ?? this.props.price.currency,
      );
    }

    if (params.coverImagePublicId !== undefined) {
      this.props.coverImagePublicId = params.coverImagePublicId?.trim() || null;
    }

    if (params.coverImageUrl !== undefined) {
      const coverImageUrl = params.coverImageUrl.trim();
      if (!coverImageUrl) {
        throw new ValidationDomainException(
          'ReadyGift must have its own cover image URL representing the full composition.',
          'MISSING_READY_GIFT_COVER_IMAGE',
        );
      }
      this.props.coverImageUrl = coverImageUrl;
    }

    if (params.items !== undefined) {
      this.props.items = ReadyGift.validateItems(params.items);
    }

    if (params.status !== undefined) {
      if (params.status === ReadyGiftStatus.PUBLISHED && this.props.items.length === 0) {
        throw new ValidationDomainException(
          'Cannot publish a ReadyGift without products.',
          'EMPTY_READY_GIFT',
        );
      }
      this.props.status = params.status;
    }

    this.props.updatedAt = params.now;
  }

  public archive(now: Date): void {
    this.props.status = ReadyGiftStatus.ARCHIVED;
    this.props.updatedAt = now;
  }

  private static validateItems(
    items: Array<{ productId: string; quantity: number }>,
  ): ReadyGiftItemProps[] {
    if (!items || items.length === 0) {
      throw new ValidationDomainException(
        'ReadyGift must contain at least one product.',
        'EMPTY_READY_GIFT',
      );
    }

    const seenProductIds = new Set<string>();
    const validated: ReadyGiftItemProps[] = [];

    for (const item of items) {
      if (seenProductIds.has(item.productId)) {
        throw new ValidationDomainException(
          `Duplicate product (${item.productId}) is not allowed in the same ReadyGift.`,
          'DUPLICATE_READY_GIFT_PRODUCT',
        );
      }
      seenProductIds.add(item.productId);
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

  public get name(): string {
    return this.props.name;
  }

  public get slug(): Slug {
    return this.props.slug;
  }

  public get description(): string {
    return this.props.description;
  }

  public get price(): Money {
    return this.props.price;
  }

  public get coverImagePublicId(): string | null {
    return this.props.coverImagePublicId;
  }

  public get coverImageUrl(): string {
    return this.props.coverImageUrl;
  }

  public get status(): ReadyGiftStatus {
    return this.props.status;
  }

  public get items(): ReadyGiftItemProps[] {
    return [...this.props.items];
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
