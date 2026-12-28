import { EntityNotFoundDomainException, ValidationDomainException } from '../../../shared/domain/exceptions/domain.exception';
import { CategoryRepositoryPort } from './ports/category-repository.port';

export async function validateCategoryParent(
  repository: CategoryRepositoryPort,
  parentId?: string | null,
  categoryId?: string,
): Promise<void> {
  const visited = new Set<string>();
  if (categoryId) visited.add(categoryId);
  let current = parentId;
  while (current) {
    if (visited.has(current)) {
      throw new ValidationDomainException('A category cannot be its own ancestor.', 'CATEGORY_CYCLE');
    }
    visited.add(current);
    const parent = await repository.findById(current);
    if (!parent) throw new EntityNotFoundDomainException('Category', current);
    current = parent.parentId;
  }
}
