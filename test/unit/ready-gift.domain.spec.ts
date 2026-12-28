import { ValidationDomainException } from '../../src/shared/domain/exceptions/domain.exception';
import {
  ReadyGift,
  ReadyGiftStatus,
} from '../../src/modules/catalog/domain/entities/ready-gift.entity';

describe('ReadyGift Domain Entity', () => {
  const now = new Date('2026-12-04T00:00:00.000Z');

  it('creates a valid ReadyGift with dedicated cover image and distinct products', () => {
    const gift = ReadyGift.createNew({
      id: 'gift-1',
      name: 'Surpresa Especial',
      description: 'Chocolate, peluche e caneca personalizada.',
      priceAmount: 450000,
      priceCurrency: 'AOA',
      coverImageUrl: 'https://res.cloudinary.com/demo/image/upload/surpresa.jpg',
      status: ReadyGiftStatus.PUBLISHED,
      items: [
        { productId: 'prod-1', quantity: 1 },
        { productId: 'prod-2', quantity: 2 },
      ],
      now,
    });

    expect(gift.name).toBe('Surpresa Especial');
    expect(gift.slug.value).toBe('surpresa-especial');
    expect(gift.items).toHaveLength(2);
    expect(gift.price.amount).toBe(450000);
  });

  it('rejects creating a ReadyGift without products', () => {
    expect(() =>
      ReadyGift.createNew({
        id: 'gift-1',
        name: 'Empty Gift',
        description: 'Should fail validation.',
        priceAmount: 1000,
        coverImageUrl: 'https://res.cloudinary.com/demo/image/upload/surpresa.jpg',
        items: [],
        now,
      }),
    ).toThrow(ValidationDomainException);
  });

  it('rejects duplicate products inside the same ReadyGift', () => {
    expect(() =>
      ReadyGift.createNew({
        id: 'gift-1',
        name: 'Duplicate Gift',
        description: 'Has duplicate product IDs.',
        priceAmount: 1000,
        coverImageUrl: 'https://res.cloudinary.com/demo/image/upload/surpresa.jpg',
        items: [
          { productId: 'prod-1', quantity: 1 },
          { productId: 'prod-1', quantity: 2 },
        ],
        now,
      }),
    ).toThrow(ValidationDomainException);
  });

  it('rejects missing coverImageUrl', () => {
    expect(() =>
      ReadyGift.createNew({
        id: 'gift-1',
        name: 'No Cover',
        description: 'Missing cover image URL.',
        priceAmount: 1000,
        coverImageUrl: '   ',
        items: [{ productId: 'prod-1', quantity: 1 }],
        now,
      }),
    ).toThrow(ValidationDomainException);
  });

  it('rejects non-positive item quantity', () => {
    expect(() =>
      ReadyGift.createNew({
        id: 'gift-1',
        name: 'Zero Qty',
        description: 'Invalid item quantity.',
        priceAmount: 1000,
        coverImageUrl: 'https://res.cloudinary.com/demo/image/upload/surpresa.jpg',
        items: [{ productId: 'prod-1', quantity: 0 }],
        now,
      }),
    ).toThrow(ValidationDomainException);
  });
});
