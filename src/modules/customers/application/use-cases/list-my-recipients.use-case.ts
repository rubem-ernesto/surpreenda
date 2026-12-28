import { Inject, Injectable } from '@nestjs/common';
import {
  normalizePagination,
  PaginatedResult,
} from '../../../../shared/application/pagination/pagination';
import {
  RecipientOutput,
  toRecipientOutput,
} from '../mappers/recipient-output.mapper';
import {
  RECIPIENT_REPOSITORY_PORT,
  RecipientRepositoryPort,
} from '../ports/recipient-repository.port';

@Injectable()
export class ListMyRecipientsUseCase {
  constructor(
    @Inject(RECIPIENT_REPOSITORY_PORT)
    private readonly recipientRepository: RecipientRepositoryPort,
  ) {}

  public async execute(
    userId: string,
    page?: number,
    limit?: number,
  ): Promise<PaginatedResult<RecipientOutput>> {
    const pagination = normalizePagination(page, limit);
    const result = await this.recipientRepository.findManyByUserId(
      userId,
      pagination,
    );

    return {
      ...result,
      items: result.items.map(toRecipientOutput),
    };
  }
}
