import { Inject, Injectable } from '@nestjs/common';
import {
  normalizePagination,
  PaginatedResult,
} from '../../../../shared/application/pagination/pagination';
import {
  LetterTemplateOutput,
  toLetterTemplateOutput,
} from '../mappers/catalog-output.mapper';
import {
  LETTER_TEMPLATE_REPOSITORY_PORT,
  LetterTemplateFilters,
  LetterTemplateRepositoryPort,
} from '../ports/letter-template-repository.port';

@Injectable()
export class ListLetterTemplatesUseCase {
  constructor(
    @Inject(LETTER_TEMPLATE_REPOSITORY_PORT)
    private readonly letterTemplateRepository: LetterTemplateRepositoryPort,
  ) {}

  public async execute(
    page?: number,
    limit?: number,
    filters?: LetterTemplateFilters,
  ): Promise<PaginatedResult<LetterTemplateOutput>> {
    const pagination = normalizePagination(page, limit);
    const result = await this.letterTemplateRepository.findMany(
      pagination,
      filters,
    );

    return {
      ...result,
      items: result.items.map(toLetterTemplateOutput),
    };
  }
}
