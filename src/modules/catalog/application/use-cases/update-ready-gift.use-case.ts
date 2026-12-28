import { Inject, Injectable } from '@nestjs/common';
import {
  ConflictDomainException,
  EntityNotFoundDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { Slug } from '../../../../shared/domain/value-objects/slug.vo';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  TRANSACTION_MANAGER_PORT,
  TransactionManagerPort,
} from '../../../../shared/application/ports/transaction-manager.port';
import { ReadyGiftStatus } from '../../domain/entities/ready-gift.entity';
import { validateReadyGiftProducts } from '../helpers/ready-gift-validation.helper';
import {
  ReadyGiftOutput,
  toReadyGiftOutput,
} from '../mappers/catalog-output.mapper';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../ports/product-repository.port';
import {
  READY_GIFT_REPOSITORY_PORT,
  ReadyGiftRepositoryPort,
} from '../ports/ready-gift-repository.port';

export interface UpdateReadyGiftInput {
  id: string;
  name?: string;
  description?: string;
  priceAmount?: number;
  priceCurrency?: string;
  coverImagePublicId?: string | null;
  coverImageUrl?: string;
  status?: ReadyGiftStatus;
  items?: Array<{
    productId: string;
    quantity: number;
  }>;
}

@Injectable()
export class UpdateReadyGiftUseCase {
  constructor(
    @Inject(READY_GIFT_REPOSITORY_PORT)
    private readonly readyGiftRepository: ReadyGiftRepositoryPort,
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
    @Inject(TRANSACTION_MANAGER_PORT)
    private readonly transactionManager: TransactionManagerPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: UpdateReadyGiftInput): Promise<ReadyGiftOutput> {
    const updated = await this.transactionManager.run(async () => {
      const readyGift = await this.readyGiftRepository.findById(input.id);
      if (!readyGift) {
        throw new EntityNotFoundDomainException('ReadyGift', input.id);
      }

      if (input.name !== undefined) {
        const nextSlug = Slug.fromText(input.name).value;
        const existingBySlug = await this.readyGiftRepository.findBySlug(nextSlug);
        if (existingBySlug && existingBySlug.id !== readyGift.id) {
          throw new ConflictDomainException(
            'A ReadyGift with this name already exists.',
            'READY_GIFT_ALREADY_EXISTS',
          );
        }
      }

      readyGift.update({
        name: input.name,
        description: input.description,
        priceAmount: input.priceAmount,
        priceCurrency: input.priceCurrency,
        coverImagePublicId: input.coverImagePublicId,
        coverImageUrl: input.coverImageUrl,
        status: input.status,
        items: input.items,
        now: this.clock.now(),
      });

      if (
        input.items !== undefined ||
        readyGift.status === ReadyGiftStatus.PUBLISHED
      ) {
        await validateReadyGiftProducts({
          productIds: readyGift.items.map((item) => item.productId),
          targetStatus: readyGift.status,
          productRepository: this.productRepository,
        });
      }

      await this.readyGiftRepository.save(readyGift);
      return readyGift;
    });

    return toReadyGiftOutput(updated);
  }
}
