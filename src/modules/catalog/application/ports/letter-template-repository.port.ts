import {
  PaginatedResult,
  PaginationParams,
} from '../../../../shared/application/pagination/pagination';
import { LetterTemplate } from '../../domain/entities/letter-template.entity';

export const LETTER_TEMPLATE_REPOSITORY_PORT = Symbol(
  'LETTER_TEMPLATE_REPOSITORY_PORT',
);

export interface LetterTemplateFilters {
  isActive?: boolean;
  occasion?: string;
  search?: string;
}

export interface LetterTemplateRepositoryPort {
  save(template: LetterTemplate): Promise<void>;
  findById(id: string): Promise<LetterTemplate | null>;
  findMany(
    pagination: PaginationParams,
    filters?: LetterTemplateFilters,
  ): Promise<PaginatedResult<LetterTemplate>>;
}
