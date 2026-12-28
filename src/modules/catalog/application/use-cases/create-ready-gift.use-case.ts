import { Inject, Injectable } from '@nestjs/common';
import {
  ConflictDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { Slug } from '../../../../shared/domain/value-objects/slug.vo';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  ID_GENERATOR_PORT,
  IdGeneratorPort,
} from '../../../../shared/application/ports/id-generator.port';
import {
  TRANSACTION_MANAGER_PORT,
  TransactionManagerPort,
} from '../../../../shared/application/ports/transaction-manager.port';
import { ReadyGift, ReadyGiftStatus } from '../../domain/entities/ready-gift.entity';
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

export interface CreateReadyGiftInput {
  name: string;
  description: string;
  priceAmount: number;
  priceCurrency?: string;
  coverImagePublicId?: string | null;
  coverImageUrl: string;
  status?: ReadyGiftStatus;
  items: Array<{
    productId: string;
    quantity: number;
  }>;
}

@Injectable()
export class CreateReadyGiftUseCase {
  constructor(
    @Inject(READY_GIFT_REPOSITORY_PORT)
    private readonly readyGiftRepository: ReadyGiftRepositoryPort,
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
    @Inject(TRANSACTION_MANAGER_PORT)
    private readonly transactionManager: TransactionManagerPort,
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: CreateReadyGiftInput): Promise<ReadyGiftOutput> {
    const readyGift = ReadyGift.createNew({
      id: this.idGenerator.generate(),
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

    await this.transactionManager.run(async () => {
      const slug = Slug.fromText(readyGift.name);
      const existingBySlug = await this.readyGiftRepository.findBySlug(slug.value);
      if (existingBySlug) {
        throw new ConflictDomainException(
          'A ReadyGift with this name already exists.',
          'READY_GIFT_ALREADY_EXISTS',
        );
      }

      await validateReadyGiftProducts({
        productIds: readyGift.items.map((item) => item.productId),
        targetStatus: readyGift.status,
        productRepository: this.productRepository,
      });

      await this.readyGiftRepository.save(readyGift);
    });

    return toReadyGiftOutput(readyGift);
  }
}
