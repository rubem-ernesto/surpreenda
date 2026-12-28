import { Email } from '../../../../shared/domain/value-objects/email.vo';
import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';

export enum AdminRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  OPERATOR = 'OPERATOR',
}

export enum AdminStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
}

export interface AdminProps {
  id: string;
  email: Email;
  fullName: string;
  passwordHash: string;
  role: AdminRole;
  status: AdminStatus;
  createdAt: Date;
  updatedAt: Date;
}

export class Admin {
  private constructor(private readonly props: AdminProps) {}

  public static createNew(params: {
    id: string;
    email: string;
    fullName: string;
    passwordHash: string;
    role: AdminRole;
    now: Date;
  }): Admin {
    const fullName = params.fullName.trim();
    if (fullName.length < 2 || fullName.length > 120) {
      throw new ValidationDomainException(
        'Full name must be between 2 and 120 characters.',
        'INVALID_FULL_NAME',
      );
    }

    return new Admin({
      id: params.id,
      email: Email.create(params.email),
      fullName,
      passwordHash: params.passwordHash,
      role: params.role,
      status: AdminStatus.ACTIVE,
      createdAt: params.now,
      updatedAt: params.now,
    });
  }

  public static rehydrate(props: AdminProps): Admin {
    return new Admin(props);
  }

  public isActive(): boolean {
    return this.props.status === AdminStatus.ACTIVE;
  }

  public isSuperAdmin(): boolean {
    return this.props.role === AdminRole.SUPER_ADMIN;
  }

  public updateAccess(params: {
    role?: AdminRole;
    status?: AdminStatus;
    now: Date;
  }): void {
    if (params.role !== undefined) {
      this.props.role = params.role;
    }
    if (params.status !== undefined) {
      this.props.status = params.status;
    }
    this.props.updatedAt = params.now;
  }

  public get id(): string {
    return this.props.id;
  }

  public get email(): Email {
    return this.props.email;
  }

  public get fullName(): string {
    return this.props.fullName;
  }

  public get passwordHash(): string {
    return this.props.passwordHash;
  }

  public get role(): AdminRole {
    return this.props.role;
  }

  public get status(): AdminStatus {
    return this.props.status;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
