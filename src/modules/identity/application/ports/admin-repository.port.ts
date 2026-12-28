import {
  PaginatedResult,
  PaginationParams,
} from '../../../../shared/application/pagination/pagination';
import { Admin } from '../../domain/entities/admin.entity';

export const ADMIN_REPOSITORY_PORT = Symbol('ADMIN_REPOSITORY_PORT');

export interface AdminRepositoryPort {
  save(admin: Admin): Promise<void>;
  count(): Promise<number>;
  countActiveSuperAdmins(): Promise<number>;
  createInitialSuperAdminIfEmpty(admin: Admin): Promise<boolean>;
  findById(id: string): Promise<Admin | null>;
  findByEmail(email: string): Promise<Admin | null>;
  findMany(pagination: PaginationParams): Promise<PaginatedResult<Admin>>;
}
