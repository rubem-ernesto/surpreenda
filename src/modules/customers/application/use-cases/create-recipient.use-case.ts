import { Inject, Injectable } from '@nestjs/common';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  ID_GENERATOR_PORT,
  IdGeneratorPort,
} from '../../../../shared/application/ports/id-generator.port';
import { Recipient } from '../../domain/entities/recipient.entity';
import {
  RecipientOutput,
  toRecipientOutput,
} from '../mappers/recipient-output.mapper';
import {
  RECIPIENT_REPOSITORY_PORT,
  RecipientRepositoryPort,
} from '../ports/recipient-repository.port';

export interface CreateRecipientInput {
  userId: string;
  fullName: string;
  phone: string;
  addressLine: string;
  municipality: string;
  province: string;
  deliveryNotes?: string | null;
}

@Injectable()
export class CreateRecipientUseCase {
  constructor(
    @Inject(RECIPIENT_REPOSITORY_PORT)
    private readonly recipientRepository: RecipientRepositoryPort,
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: CreateRecipientInput): Promise<RecipientOutput> {
    const recipient = Recipient.createNew({
      id: this.idGenerator.generate(),
      userId: input.userId,
      fullName: input.fullName,
      phone: input.phone,
      addressLine: input.addressLine,
      municipality: input.municipality,
      province: input.province,
      deliveryNotes: input.deliveryNotes,
      now: this.clock.now(),
    });

    await this.recipientRepository.save(recipient);
    return toRecipientOutput(recipient);
  }
}
