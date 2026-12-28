import {
  EntityNotFoundDomainException,
  ValidationDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { ClockPort } from '../../../../shared/application/ports/clock.port';
import { IdGeneratorPort } from '../../../../shared/application/ports/id-generator.port';
import { LetterTemplateRepositoryPort } from '../../../catalog/application/ports/letter-template-repository.port';
import { ProductRepositoryPort } from '../../../catalog/application/ports/product-repository.port';
import { ReadyGiftRepositoryPort } from '../../../catalog/application/ports/ready-gift-repository.port';
import { Product } from '../../../catalog/domain/entities/product.entity';
import { ReadyGiftStatus } from '../../../catalog/domain/entities/ready-gift.entity';
import { Cart, CartItemType } from '../../domain/entities/cart.entity';
import { CustomGift } from '../../domain/entities/custom-gift.entity';
import { CartRepositoryPort } from '../ports/cart-repository.port';
import { CustomGiftRepositoryPort } from '../ports/custom-gift-repository.port';

export interface CartCustomGiftItemOutput {
  productId: string;
  productName: string;
  unitPriceAmount: number;
  unitPriceCurrency: string;
  quantity: number;
  isAvailable: boolean;
}

export interface CartItemOutput {
  id: string;
  itemType: CartItemType;
  quantity: number;
  unitPriceAmount: number;
  lineTotalAmount: number;
  currency: string;
  isAvailable: boolean;
  product?: { id: string; name: string; imageUrl: string | null };
  readyGift?: {
    id: string;
    name: string;
    coverImageUrl: string;
  };
  customGift?: {
    id: string;
    name: string | null;
    items: CartCustomGiftItemOutput[];
  };
  letterTemplateId: string | null;
  customMessage: string | null;
}

export interface CartOutput {
  id: string;
  userId: string;
  items: CartItemOutput[];
  totalAmount: number;
  currency: string;
  updatedAt: Date;
}

export async function getOrCreateCart(params: {
  userId: string;
  cartRepository: CartRepositoryPort;
  idGenerator: IdGeneratorPort;
  clock: ClockPort;
}): Promise<Cart> {
  const existing = await params.cartRepository.findByUserId(params.userId);
  if (existing) {
    return existing;
  }

  const cart = Cart.createEmpty({
    id: params.idGenerator.generate(),
    userId: params.userId,
    now: params.clock.now(),
  });
  await params.cartRepository.save(cart);
  return cart;
}

export async function validateActiveLetterTemplate(
  letterTemplateId: string | null | undefined,
  letterTemplateRepository: LetterTemplateRepositoryPort,
): Promise<void> {
  if (!letterTemplateId) {
    return;
  }
  const template = await letterTemplateRepository.findById(letterTemplateId);
  if (!template) {
    throw new EntityNotFoundDomainException('LetterTemplate', letterTemplateId);
  }
  if (!template.isActive) {
    throw new ValidationDomainException(
      'Selected letter template is not active.',
      'INACTIVE_LETTER_TEMPLATE',
    );
  }
}

export async function validateAndLoadCustomGiftProducts(
  productIds: string[],
  productRepository: ProductRepositoryPort,
): Promise<Map<string, Product>> {
  const products = await productRepository.findByIds(productIds);
  const byId = new Map(products.map((p) => [p.id, p]));

  let expectedCurrency: string | null = null;
  for (const productId of productIds) {
    const product = byId.get(productId);
    if (!product) {
      throw new EntityNotFoundDomainException('Product', productId);
    }
    if (!product.isAvailable()) {
      throw new ValidationDomainException(
        `Product (${product.name}) is currently unavailable for customization.`,
        'UNAVAILABLE_PRODUCT_FOR_CUSTOM_GIFT',
      );
    }
    if (expectedCurrency === null) {
      expectedCurrency = product.price.currency;
    } else if (product.price.currency !== expectedCurrency) {
      throw new ValidationDomainException(
        'All products in a CustomGift must share the same currency.',
        'MIXED_PRODUCT_CURRENCY',
      );
    }
  }

  return byId;
}

export async function buildCartOutput(params: {
  cart: Cart;
  readyGiftRepository: ReadyGiftRepositoryPort;
  customGiftRepository: CustomGiftRepositoryPort;
  productRepository: ProductRepositoryPort;
}): Promise<CartOutput> {
  const readyGiftIds = params.cart.items
    .filter((item) => item.itemType === CartItemType.READY_GIFT && item.readyGiftId)
    .map((item) => item.readyGiftId as string);

  const customGiftIds = params.cart.items
    .filter((item) => item.itemType === CartItemType.CUSTOM_GIFT && item.customGiftId)
    .map((item) => item.customGiftId as string);

  const [readyGifts, customGifts] = await Promise.all([
    Promise.all(readyGiftIds.map((id) => params.readyGiftRepository.findById(id))),
    params.customGiftRepository.findByIds(customGiftIds),
  ]);

  const readyGiftMap = new Map(
    readyGifts.filter((gift): gift is NonNullable<typeof gift> => gift !== null).map((g) => [g.id, g]),
  );
  const customGiftMap = new Map<string, CustomGift>(
    customGifts.map((gift) => [gift.id, gift]),
  );

  const customProductIds = Array.from(
    new Set(
      [...customGifts.flatMap((gift) => gift.items.map((entry) => entry.productId)),
       ...params.cart.items.flatMap((item) => item.productId ? [item.productId] : [])],
    ),
  );
  const customProducts = await params.productRepository.findByIds(customProductIds);
  const productMap = new Map(customProducts.map((product) => [product.id, product]));

  const outputItems: CartItemOutput[] = [];
  let totalAmount = 0;
  let cartCurrency = 'AOA';

  for (const item of params.cart.items) {
    if (item.itemType === CartItemType.PRODUCT && item.productId) {
      const product = productMap.get(item.productId);
      const unitPriceAmount = product?.price.amount ?? 0;
      const currency = product?.price.currency ?? cartCurrency;
      cartCurrency = currency;
      const lineTotalAmount = unitPriceAmount * item.quantity.value;
      totalAmount += lineTotalAmount;
      outputItems.push({
        id: item.id, itemType: item.itemType, quantity: item.quantity.value,
        unitPriceAmount, lineTotalAmount, currency,
        isAvailable: Boolean(product?.isAvailable() && product.isIndividuallySellable),
        product: product ? { id: product.id, name: product.name, imageUrl: product.images[0]?.url ?? null } : undefined,
        letterTemplateId: null, customMessage: null,
      });
      continue;
    }
    if (item.itemType === CartItemType.READY_GIFT && item.readyGiftId) {
      const readyGift = readyGiftMap.get(item.readyGiftId);
      const unitPriceAmount = readyGift ? readyGift.price.amount : 0;
      const currency = readyGift ? readyGift.price.currency : cartCurrency;
      cartCurrency = currency;
      const lineTotalAmount = unitPriceAmount * item.quantity.value;
      totalAmount += lineTotalAmount;

      outputItems.push({
        id: item.id,
        itemType: item.itemType,
        quantity: item.quantity.value,
        unitPriceAmount,
        lineTotalAmount,
        currency,
        isAvailable: readyGift?.status === ReadyGiftStatus.PUBLISHED,
        readyGift: readyGift
          ? {
              id: readyGift.id,
              name: readyGift.name,
              coverImageUrl: readyGift.coverImageUrl,
            }
          : undefined,
        letterTemplateId: item.letterTemplateId,
        customMessage: item.customMessage,
      });
      continue;
    }

    if (item.itemType === CartItemType.CUSTOM_GIFT && item.customGiftId) {
      const customGift = customGiftMap.get(item.customGiftId);
      let unitPriceAmount = 0;
      let currency = cartCurrency;
      let allProductsAvailable = Boolean(customGift && customGift.items.length > 0);
      const giftItemsOutput: CartCustomGiftItemOutput[] = [];

      if (customGift) {
        for (const giftItem of customGift.items) {
          const product = productMap.get(giftItem.productId);
          const productAvailable = Boolean(product && product.isAvailable());
          if (!productAvailable) {
            allProductsAvailable = false;
          }
          const productPrice = product ? product.price.amount : 0;
          if (product) {
            currency = product.price.currency;
            cartCurrency = currency;
          }
          unitPriceAmount += productPrice * giftItem.quantity.value;

          giftItemsOutput.push({
            productId: giftItem.productId,
            productName: product ? product.name : 'Unavailable product',
            unitPriceAmount: productPrice,
            unitPriceCurrency: currency,
            quantity: giftItem.quantity.value,
            isAvailable: productAvailable,
          });
        }
      }

      const lineTotalAmount = unitPriceAmount * item.quantity.value;
      totalAmount += lineTotalAmount;

      outputItems.push({
        id: item.id,
        itemType: item.itemType,
        quantity: item.quantity.value,
        unitPriceAmount,
        lineTotalAmount,
        currency,
        isAvailable: allProductsAvailable,
        customGift: customGift
          ? {
              id: customGift.id,
              name: customGift.name,
              items: giftItemsOutput,
            }
          : undefined,
        letterTemplateId: item.letterTemplateId,
        customMessage: item.customMessage,
      });
    }
  }

  return {
    id: params.cart.id,
    userId: params.cart.userId,
    items: outputItems,
    totalAmount,
    currency: cartCurrency,
    updatedAt: params.cart.updatedAt,
  };
}
