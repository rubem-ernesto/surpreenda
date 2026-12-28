import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';

export interface RecipientProps {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  addressLine: string;
  municipality: string;
  province: string;
  deliveryNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class Recipient {
  private constructor(private readonly props: RecipientProps) {}

  public static createNew(params: {
    id: string;
    userId: string;
    fullName: string;
    phone: string;
    addressLine: string;
    municipality: string;
    province: string;
    deliveryNotes?: string | null;
    now: Date;
  }): Recipient {
    return new Recipient({
      id: params.id,
      userId: params.userId,
      fullName: Recipient.validateText(params.fullName, 'Recipient name', 2, 120),
      phone: Recipient.validatePhone(params.phone),
      addressLine: Recipient.validateText(params.addressLine, 'Address line', 4, 250),
      municipality: Recipient.validateText(params.municipality, 'Municipality', 2, 100),
      province: Recipient.validateText(params.province, 'Province', 2, 100),
      deliveryNotes: Recipient.normalizeNotes(params.deliveryNotes),
      createdAt: params.now,
      updatedAt: params.now,
    });
  }

  public static rehydrate(props: RecipientProps): Recipient {
    return new Recipient(props);
  }

  public update(params: {
    fullName?: string;
    phone?: string;
    addressLine?: string;
    municipality?: string;
    province?: string;
    deliveryNotes?: string | null;
    now: Date;
  }): void {
    if (params.fullName !== undefined) {
      this.props.fullName = Recipient.validateText(
        params.fullName,
        'Recipient name',
        2,
        120,
      );
    }
    if (params.phone !== undefined) {
      this.props.phone = Recipient.validatePhone(params.phone);
    }
    if (params.addressLine !== undefined) {
      this.props.addressLine = Recipient.validateText(
        params.addressLine,
        'Address line',
        4,
        250,
      );
    }
    if (params.municipality !== undefined) {
      this.props.municipality = Recipient.validateText(
        params.municipality,
        'Municipality',
        2,
        100,
      );
    }
    if (params.province !== undefined) {
      this.props.province = Recipient.validateText(
        params.province,
        'Province',
        2,
        100,
      );
    }
    if (params.deliveryNotes !== undefined) {
      this.props.deliveryNotes = Recipient.normalizeNotes(params.deliveryNotes);
    }
    this.props.updatedAt = params.now;
  }

  private static validateText(
    raw: string,
    field: string,
    min: number,
    max: number,
  ): string {
    const trimmed = raw.trim();
    if (trimmed.length < min || trimmed.length > max) {
      throw new ValidationDomainException(
        `${field} must be between ${min} and ${max} characters.`,
        'INVALID_RECIPIENT_FIELD',
      );
    }
    return trimmed;
  }

  private static validatePhone(raw: string): string {
    // Accept common visual separators while storing a consistent number.
    const phone = raw.trim().replace(/[\s().-]/g, '');
    if (!/^\+?[0-9]{7,20}$/.test(phone)) {
      throw new ValidationDomainException(
        'Recipient phone must contain 7 to 20 digits (optional leading +).',
        'INVALID_RECIPIENT_PHONE',
      );
    }
    return phone;
  }

  private static normalizeNotes(raw?: string | null): string | null {
    const notes = raw?.trim() || null;
    if (notes !== null && notes.length > 500) {
      throw new ValidationDomainException(
        'Delivery notes cannot exceed 500 characters.',
        'INVALID_DELIVERY_NOTES',
      );
    }
    return notes;
  }

  public get id(): string {
    return this.props.id;
  }

  public get userId(): string {
    return this.props.userId;
  }

  public get fullName(): string {
    return this.props.fullName;
  }

  public get phone(): string {
    return this.props.phone;
  }

  public get addressLine(): string {
    return this.props.addressLine;
  }

  public get municipality(): string {
    return this.props.municipality;
  }

  public get province(): string {
    return this.props.province;
  }

  public get deliveryNotes(): string | null {
    return this.props.deliveryNotes;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
