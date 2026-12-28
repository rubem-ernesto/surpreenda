import {
  PaginatedResult,
  PaginationParams,
} from '../../../../shared/application/pagination/pagination';
import { Recipient } from '../../domain/entities/recipient.entity';

export const RECIPIENT_REPOSITORY_PORT = Symbol('RECIPIENT_REPOSITORY_PORT');

export interface RecipientRepositoryPort {
  save(recipient: Recipient): Promise<void>;
  findById(id: string): Promise<Recipient | null>;
  findManyByUserId(
    userId: string,
    pagination: PaginationParams,
  ): Promise<PaginatedResult<Recipient>>;
  deleteById(id: string): Promise<void>;
}
