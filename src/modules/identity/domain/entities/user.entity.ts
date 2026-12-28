import { Email } from '../../../../shared/domain/value-objects/email.vo';
import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
}

export interface UserProps {
  id: string;
  email: Email;
  phone: string | null;
  fullName: string;
  passwordHash: string;
  status: UserStatus;
  emailVerifiedAt: Date | null;
  phoneVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class User {
  private constructor(private readonly props: UserProps) {}

  public static createNew(params: {
    id: string;
    email: string;
    phone?: string | null;
    fullName: string;
    passwordHash: string;
    now: Date;
  }): User {
    return new User({
      id: params.id,
      email: Email.create(params.email),
      phone: User.normalizePhone(params.phone),
      fullName: User.normalizeFullName(params.fullName),
      passwordHash: params.passwordHash,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: null,
      phoneVerifiedAt: null,
      createdAt: params.now,
      updatedAt: params.now,
    });
  }

  public static rehydrate(props: UserProps): User {
    return new User(props);
  }

  private static normalizeFullName(raw: string): string {
    const fullName = raw.trim();
    if (fullName.length < 2 || fullName.length > 120) {
      throw new ValidationDomainException(
        'Full name must be between 2 and 120 characters.',
        'INVALID_FULL_NAME',
      );
    }
    return fullName;
  }

  private static normalizePhone(raw?: string | null): string | null {
    const phone = raw?.trim() || null;
    if (phone !== null && !/^\+?[0-9]{7,20}$/.test(phone)) {
      throw new ValidationDomainException(
        'Phone number must contain 7 to 20 digits (optional leading +).',
        'INVALID_PHONE_NUMBER',
      );
    }
    return phone;
  }

  public updateProfile(params: {
    fullName?: string;
    phone?: string | null;
    now: Date;
  }): void {
    if (params.fullName !== undefined) {
      this.props.fullName = User.normalizeFullName(params.fullName);
    }
    if (params.phone !== undefined) {
      const nextPhone = User.normalizePhone(params.phone);
      if (nextPhone !== this.props.phone) {
        this.props.phone = nextPhone;
        this.props.phoneVerifiedAt = null;
      }
    }
    this.props.updatedAt = params.now;
  }

  public changePasswordHash(passwordHash: string, now: Date): void {
    this.props.passwordHash = passwordHash;
    this.props.updatedAt = now;
  }

  public markEmailVerified(now: Date): void {
    this.props.emailVerifiedAt = now;
    this.props.updatedAt = now;
  }

  public markPhoneVerified(now: Date): void {
    if (!this.props.phone) {
      throw new ValidationDomainException(
        'User does not have a phone number configured.',
        'PHONE_NOT_CONFIGURED',
      );
    }
    this.props.phoneVerifiedAt = now;
    this.props.updatedAt = now;
  }

  public isActive(): boolean {
    return this.props.status === UserStatus.ACTIVE;
  }

  public setStatus(status: UserStatus, now: Date): void {
    this.props.status = status;
    this.props.updatedAt = now;
  }

  public get id(): string {
    return this.props.id;
  }

  public get email(): Email {
    return this.props.email;
  }

  public get phone(): string | null {
    return this.props.phone;
  }

  public get fullName(): string {
    return this.props.fullName;
  }

  public get passwordHash(): string {
    return this.props.passwordHash;
  }

  public get status(): UserStatus {
    return this.props.status;
  }

  public get emailVerifiedAt(): Date | null {
    return this.props.emailVerifiedAt;
  }

  public get phoneVerifiedAt(): Date | null {
    return this.props.phoneVerifiedAt;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
