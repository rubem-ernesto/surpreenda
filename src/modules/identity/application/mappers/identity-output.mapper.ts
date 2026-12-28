import { Admin, AdminRole, AdminStatus } from '../../domain/entities/admin.entity';
import { User, UserStatus } from '../../domain/entities/user.entity';

export interface UserSummaryOutput {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  status: UserStatus;
  emailVerifiedAt: Date | null;
  phoneVerifiedAt: Date | null;
  createdAt: Date;
}

export interface AdminSummaryOutput {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  status: AdminStatus;
  createdAt: Date;
}

export interface PublicTokensOutput {
  accessToken: string;
  refreshToken: string;
}

export function toUserSummary(user: User): UserSummaryOutput {
  return {
    id: user.id,
    email: user.email.value,
    fullName: user.fullName,
    phone: user.phone,
    status: user.status,
    emailVerifiedAt: user.emailVerifiedAt,
    phoneVerifiedAt: user.phoneVerifiedAt,
    createdAt: user.createdAt,
  };
}

export function toAdminSummary(admin: Admin): AdminSummaryOutput {
  return {
    id: admin.id,
    email: admin.email.value,
    fullName: admin.fullName,
    role: admin.role,
    status: admin.status,
    createdAt: admin.createdAt,
  };
}
