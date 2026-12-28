import { categoryDescendantIds } from '../../src/modules/catalog/application/category-descendants';
import { validateCategoryParent } from '../../src/modules/catalog/application/category-parent';
import type { CategoryRepositoryPort } from '../../src/modules/catalog/application/ports/category-repository.port';

describe('Category hierarchy', () => {
  const categories = [
    { id: 'root', parentId: null },
    { id: 'child', parentId: 'root' },
    { id: 'grandchild', parentId: 'child' },
    { id: 'other', parentId: null },
  ];
  const repository = {
    findById: async (id: string) => categories.find((category) => category.id === id) ?? null,
  } as unknown as CategoryRepositoryPort;

  it('includes descendants at every depth', () => {
    expect(categoryDescendantIds('root', categories)).toEqual(['root', 'child', 'grandchild']);
    expect(categoryDescendantIds('child', categories)).toEqual(['child', 'grandchild']);
  });

  it('rejects missing parents and cycles', async () => {
    await expect(validateCategoryParent(repository, 'grandchild', 'root')).rejects.toThrow();
    await expect(validateCategoryParent(repository, 'missing')).rejects.toThrow();
    await expect(validateCategoryParent(repository, 'other', 'root')).resolves.toBeUndefined();
  });
});
