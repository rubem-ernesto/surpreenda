import { ValidationDomainException } from '../exceptions/domain.exception';

export class Email {
  private static readonly EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  private constructor(public readonly value: string) {}

  public static create(raw: string): Email {
    const normalized = raw.trim().toLowerCase();
    if (!normalized || normalized.length > 254 || !Email.EMAIL_REGEX.test(normalized)) {
      throw new ValidationDomainException('Invalid email address.', 'INVALID_EMAIL');
    }
    return new Email(normalized);
  }

  public equals(other: Email): boolean {
    return this.value === other.value;
  }
}
