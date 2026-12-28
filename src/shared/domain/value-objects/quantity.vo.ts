import { ValidationDomainException } from '../exceptions/domain.exception';

export class Quantity {
  private constructor(public readonly value: number) {}

  public static create(value: number): Quantity {
    if (!Number.isInteger(value) || value <= 0) {
      throw new ValidationDomainException(
        'Quantity must be a positive integer.',
        'INVALID_QUANTITY',
      );
    }
    return new Quantity(value);
  }
}
