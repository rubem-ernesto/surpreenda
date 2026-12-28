import { ValidationDomainException } from '../exceptions/domain.exception';

export class Slug {
  private constructor(public readonly value: string) {}

  public static fromText(raw: string): Slug {
    const normalized = raw
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!normalized) {
      throw new ValidationDomainException('Slug cannot be empty.', 'INVALID_SLUG');
    }

    return new Slug(normalized);
  }
}
