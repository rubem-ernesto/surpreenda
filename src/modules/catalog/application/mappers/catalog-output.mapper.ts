import { Category } from '../../domain/entities/category.entity';
import { LetterTemplate } from '../../domain/entities/letter-template.entity';
import { Product, ProductStatus } from '../../domain/entities/product.entity';
import { ReadyGift, ReadyGiftStatus } from '../../domain/entities/ready-gift.entity';

export interface CategoryOutput {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
}

export interface ProductOutput {
  id: string;
  storeId: string;
  categoryId: string;
  name: string;
  description: string;
  priceAmount: number;
  priceCurrency: string;
  status: ProductStatus;
  isIndividuallySellable: boolean;
  images: Array<{
    id: string;
    cloudinaryPublicId: string | null;
    url: string;
    altText: string | null;
    sortOrder: number;
  }>;
  createdAt: Date;
}

export interface ReadyGiftOutput {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceAmount: number;
  priceCurrency: string;
  coverImagePublicId: string | null;
  coverImageUrl: string;
  status: ReadyGiftStatus;
  items: Array<{
    productId: string;
    quantity: number;
  }>;
  createdAt: Date;
}

export function toCategoryOutput(category: Category): CategoryOutput {
  return {
    id: category.id,
    parentId: category.parentId,
    name: category.name,
    slug: category.slug.value,
    description: category.description,
    isActive: category.isActive,
    createdAt: category.createdAt,
  };
}

export function toProductOutput(product: Product): ProductOutput {
  return {
    id: product.id,
    storeId: product.storeId,
    categoryId: product.categoryId,
    name: product.name,
    description: product.description,
    priceAmount: product.price.amount,
    priceCurrency: product.price.currency,
    status: product.status,
    isIndividuallySellable: product.isIndividuallySellable,
    images: product.images.map((image) => ({
      id: image.id,
      cloudinaryPublicId: image.cloudinaryPublicId,
      url: image.url,
      altText: image.altText,
      sortOrder: image.sortOrder,
    })),
    createdAt: product.createdAt,
  };
}

export function toReadyGiftOutput(readyGift: ReadyGift): ReadyGiftOutput {
  return {
    id: readyGift.id,
    name: readyGift.name,
    slug: readyGift.slug.value,
    description: readyGift.description,
    priceAmount: readyGift.price.amount,
    priceCurrency: readyGift.price.currency,
    coverImagePublicId: readyGift.coverImagePublicId,
    coverImageUrl: readyGift.coverImageUrl,
    status: readyGift.status,
    items: readyGift.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity.value,
    })),
    createdAt: readyGift.createdAt,
  };
}

export interface LetterTemplateOutput {
  id: string;
  title: string;
  occasion: string;
  body: string;
  isActive: boolean;
  createdAt: Date;
}

export function toLetterTemplateOutput(
  template: LetterTemplate,
): LetterTemplateOutput {
  return {
    id: template.id,
    title: template.title,
    occasion: template.occasion,
    body: template.body,
    isActive: template.isActive,
    createdAt: template.createdAt,
  };
}
