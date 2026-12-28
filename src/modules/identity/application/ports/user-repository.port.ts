import {
  PaginatedResult,
  PaginationParams,
} from '../../../../shared/application/pagination/pagination';
import { User } from '../../domain/entities/user.entity';

export const USER_REPOSITORY_PORT = Symbol('USER_REPOSITORY_PORT');

export interface UserRepositoryPort {
  save(user: User): Promise<void>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findMany(pagination: PaginationParams): Promise<PaginatedResult<User>>;
}
