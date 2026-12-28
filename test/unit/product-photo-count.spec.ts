import { Product, ProductStatus } from '../../src/modules/catalog/domain/entities/product.entity';

describe('Product photo count', () => {
  const create = (count: number, status = ProductStatus.AVAILABLE) => Product.createNew({
    id: 'product', storeId: 'store', categoryId: 'category',
    name: 'Produto', description: 'Descrição do produto', priceAmount: 100,
    status, now: new Date(),
    images: Array.from({ length: count }, (_, index) => ({ id: String(index), url: `https://example.com/${index}.jpg` })),
  });

  it('requires one to four photos for available products', () => {
    expect(() => create(0)).toThrow();
    expect(() => create(1)).not.toThrow();
    expect(() => create(4)).not.toThrow();
    expect(() => create(5)).toThrow();
  });

  it('keeps an incomplete product unavailable until photos are ready', () => {
    const draft = create(0, ProductStatus.UNAVAILABLE);
    expect(() => draft.update({ status: ProductStatus.AVAILABLE, now: new Date() })).toThrow();
  });
});
