import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { Slug } from '../../../../shared/domain/value-objects/slug.vo';

export interface CategoryProps {
  id: string;
  parentId?: string | null;
  name: string;
  slug: Slug;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class Category {
  private constructor(private readonly props: CategoryProps) {}

  public static createNew(params: {
    id: string;
    name: string;
    parentId?: string | null;
    description?: string | null;
    now: Date;
  }): Category {
    const name = params.name.trim();
    if (name.length < 2 || name.length > 100) {
      throw new ValidationDomainException(
        'Category name must be between 2 and 100 characters.',
        'INVALID_CATEGORY_NAME',
      );
    }

    return new Category({
      id: params.id,
      parentId: params.parentId ?? null,
      name,
      slug: Slug.fromText(name),
      description: params.description?.trim() || null,
      isActive: true,
      createdAt: params.now,
      updatedAt: params.now,
    });
  }

  public static rehydrate(props: CategoryProps): Category {
    return new Category(props);
  }

  public update(params: {
    parentId?: string | null;
    name?: string;
    description?: string | null;
    isActive?: boolean;
    now: Date;
  }): void {
    if (params.parentId !== undefined) this.props.parentId = params.parentId;
    if (params.name !== undefined) {
      const name = params.name.trim();
      if (name.length < 2 || name.length > 100) {
        throw new ValidationDomainException(
          'Category name must be between 2 and 100 characters.',
          'INVALID_CATEGORY_NAME',
        );
      }
      this.props.name = name;
      this.props.slug = Slug.fromText(name);
    }

    if (params.description !== undefined) {
      this.props.description = params.description?.trim() || null;
    }

    if (params.isActive !== undefined) {
      this.props.isActive = params.isActive;
    }

    this.props.updatedAt = params.now;
  }

  public get id(): string {
    return this.props.id;
  }

  public get parentId(): string | null {
    return this.props.parentId ?? null;
  }

  public get name(): string {
    return this.props.name;
  }

  public get slug(): Slug {
    return this.props.slug;
  }

  public get description(): string | null {
    return this.props.description;
  }

  public get isActive(): boolean {
    return this.props.isActive;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
