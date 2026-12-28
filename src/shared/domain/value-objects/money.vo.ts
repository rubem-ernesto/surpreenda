import { ValidationDomainException } from '../exceptions/domain.exception';

export class Money {
  private constructor(
    public readonly amount: number,
    public readonly currency: string,
  ) {}

  public static create(amount: number, currency = 'AOA'): Money {
    if (!Number.isInteger(amount) || amount < 0) {
      throw new ValidationDomainException(
        'Money amount must be a non-negative integer in minor units.',
        'INVALID_MONEY_AMOUNT',
      );
    }

    const normalizedCurrency = currency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(normalizedCurrency)) {
      throw new ValidationDomainException(
        'Currency must be a valid 3-letter ISO code.',
        'INVALID_CURRENCY',
      );
    }

    return new Money(amount, normalizedCurrency);
  }

  public static positive(amount: number, currency = 'AOA'): Money {
    const money = Money.create(amount, currency);
    if (money.amount <= 0) {
      throw new ValidationDomainException(
        'Money amount must be greater than zero.',
        'NON_POSITIVE_MONEY_AMOUNT',
      );
    }
    return money;
  }

  public equals(other: Money): boolean {
    return this.amount === other.amount && this.currency === other.currency;
  }
}
