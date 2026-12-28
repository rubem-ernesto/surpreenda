import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  ReadyGiftOutput,
  toReadyGiftOutput,
} from '../mappers/catalog-output.mapper';
import {
  READY_GIFT_REPOSITORY_PORT,
  ReadyGiftRepositoryPort,
} from '../ports/ready-gift-repository.port';

@Injectable()
export class ArchiveReadyGiftUseCase {
  constructor(
    @Inject(READY_GIFT_REPOSITORY_PORT)
    private readonly readyGiftRepository: ReadyGiftRepositoryPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(id: string): Promise<ReadyGiftOutput> {
    const readyGift = await this.readyGiftRepository.findById(id);
    if (!readyGift) {
      throw new EntityNotFoundDomainException('ReadyGift', id);
    }

    readyGift.archive(this.clock.now());
    await this.readyGiftRepository.save(readyGift);
    return toReadyGiftOutput(readyGift);
  }
}
