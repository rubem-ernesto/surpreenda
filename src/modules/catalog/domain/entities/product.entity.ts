import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { Money } from '../../../../shared/domain/value-objects/money.vo';

export enum ProductStatus {
  AVAILABLE = 'AVAILABLE',
  UNAVAILABLE = 'UNAVAILABLE',
  ARCHIVED = 'ARCHIVED',
}

export interface ProductImageProps {
  id: string;
  cloudinaryPublicId: string | null;
  url: string;
  altText: string | null;
  sortOrder: number;
  createdAt: Date;
}

export interface ProductProps {
  id: string;
  storeId: string;
  storeActive?: boolean;
  categoryId: string;
  name: string;
  description: string;
  price: Money;
  status: ProductStatus;
  isIndividuallySellable: boolean;
  images: ProductImageProps[];
  createdAt: Date;
  updatedAt: Date;
}

export class Product {
  private constructor(private readonly props: ProductProps) {}

  public static createNew(params: {
    id: string;
    storeId: string;
    categoryId: string;
    name: string;
    description: string;
    priceAmount: number;
    priceCurrency?: string;
    status?: ProductStatus;
    isIndividuallySellable?: boolean;
    images?: Array<{
      id: string;
      cloudinaryPublicId?: string | null;
      url: string;
      altText?: string | null;
      sortOrder?: number;
    }>;
    now: Date;
  }): Product {
    const name = params.name.trim();
    if (name.length < 2 || name.length > 150) {
      throw new ValidationDomainException(
        'Product name must be between 2 and 150 characters.',
        'INVALID_PRODUCT_NAME',
      );
    }

    const description = params.description.trim();
    if (description.length < 5 || description.length > 2000) {
      throw new ValidationDomainException(
        'Product description must be between 5 and 2000 characters.',
        'INVALID_PRODUCT_DESCRIPTION',
      );
    }

    const price = Money.positive(params.priceAmount, params.priceCurrency ?? 'AOA');

    Product.validateImageCount(params.images?.length ?? 0, params.status ?? ProductStatus.AVAILABLE);
    const images: ProductImageProps[] = (params.images ?? []).map((img, index) => {
      const url = img.url.trim();
      if (!url) {
        throw new ValidationDomainException(
          'Product image URL cannot be empty.',
          'INVALID_PRODUCT_IMAGE_URL',
        );
      }
      return {
        id: img.id,
        cloudinaryPublicId: img.cloudinaryPublicId?.trim() || null,
        url,
        altText: img.altText?.trim() || null,
        sortOrder: img.sortOrder ?? index,
        createdAt: params.now,
      };
    });

    return new Product({
      id: params.id,
      storeId: params.storeId,
      storeActive: true,
      categoryId: params.categoryId,
      name,
      description,
      price,
      status: params.status ?? ProductStatus.AVAILABLE,
      isIndividuallySellable: params.isIndividuallySellable ?? true,
      images,
      createdAt: params.now,
      updatedAt: params.now,
    });
  }

  public static rehydrate(props: ProductProps): Product {
    return new Product(props);
  }

  public update(params: {
    categoryId?: string;
    name?: string;
    description?: string;
    priceAmount?: number;
    priceCurrency?: string;
    status?: ProductStatus;
    isIndividuallySellable?: boolean;
    images?: Array<{
      id: string;
      cloudinaryPublicId?: string | null;
      url: string;
      altText?: string | null;
      sortOrder?: number;
    }>;
    now: Date;
  }): void {
    if (params.categoryId !== undefined) {
      this.props.categoryId = params.categoryId;
    }

    if (params.name !== undefined) {
      const name = params.name.trim();
      if (name.length < 2 || name.length > 150) {
        throw new ValidationDomainException(
          'Product name must be between 2 and 150 characters.',
          'INVALID_PRODUCT_NAME',
        );
      }
      this.props.name = name;
    }

    if (params.description !== undefined) {
      const description = params.description.trim();
      if (description.length < 5 || description.length > 2000) {
        throw new ValidationDomainException(
          'Product description must be between 5 and 2000 characters.',
          'INVALID_PRODUCT_DESCRIPTION',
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

    if (params.status !== undefined) {
      this.props.status = params.status;
    }

    if (params.isIndividuallySellable !== undefined) {
      this.props.isIndividuallySellable = params.isIndividuallySellable;
    }

    if (params.images !== undefined) {
      this.props.images = params.images.map((img, index) => {
        const url = img.url.trim();
        if (!url) {
          throw new ValidationDomainException(
            'Product image URL cannot be empty.',
            'INVALID_PRODUCT_IMAGE_URL',
          );
        }
        return {
          id: img.id,
          cloudinaryPublicId: img.cloudinaryPublicId?.trim() || null,
          url,
          altText: img.altText?.trim() || null,
          sortOrder: img.sortOrder ?? index,
          createdAt: params.now,
        };
      });
    }

    if (params.images !== undefined || params.status !== undefined) {
      Product.validateImageCount(this.props.images.length, this.props.status);
    }

    this.props.updatedAt = params.now;
  }

  private static validateImageCount(count: number, status: ProductStatus): void {
    if (count > 4 || (status === ProductStatus.AVAILABLE && count < 1)) {
      throw new ValidationDomainException(
        'An available product must have between 1 and 4 images.',
        'INVALID_PRODUCT_IMAGE_COUNT',
      );
    }
  }

  public archive(now: Date): void {
    this.props.status = ProductStatus.ARCHIVED;
    this.props.updatedAt = now;
  }

  public isAvailable(): boolean {
    return this.props.status === ProductStatus.AVAILABLE && this.props.storeActive !== false;
  }

  public isArchived(): boolean {
    return this.props.status === ProductStatus.ARCHIVED;
  }

  public get id(): string {
    return this.props.id;
  }

  public get storeId(): string { return this.props.storeId; }

  public get categoryId(): string {
    return this.props.categoryId;
  }

  public get name(): string {
    return this.props.name;
  }

  public get description(): string {
    return this.props.description;
  }

  public get price(): Money {
    return this.props.price;
  }

  public get status(): ProductStatus {
    return this.props.status;
  }

  public get isIndividuallySellable(): boolean {
    return this.props.isIndividuallySellable;
  }

  public get images(): ProductImageProps[] {
    return [...this.props.images];
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
