import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ReadyGiftStatus } from '../../domain/entities/ready-gift.entity';
import {
  ReadyGiftOutput,
  toReadyGiftOutput,
} from '../mappers/catalog-output.mapper';
import {
  READY_GIFT_REPOSITORY_PORT,
  ReadyGiftRepositoryPort,
} from '../ports/ready-gift-repository.port';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class GetReadyGiftUseCase {
  constructor(
    @Inject(READY_GIFT_REPOSITORY_PORT)
    private readonly readyGiftRepository: ReadyGiftRepositoryPort,
  ) {}

  public async execute(
    idOrSlug: string,
    options?: { publishedOnly?: boolean },
  ): Promise<ReadyGiftOutput> {
    const readyGift = UUID_REGEX.test(idOrSlug)
      ? await this.readyGiftRepository.findById(idOrSlug)
      : await this.readyGiftRepository.findBySlug(idOrSlug);

    if (
      !readyGift ||
      (options?.publishedOnly && readyGift.status !== ReadyGiftStatus.PUBLISHED)
    ) {
      throw new EntityNotFoundDomainException('ReadyGift', idOrSlug);
    }

    return toReadyGiftOutput(readyGift);
  }
}
