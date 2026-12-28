import { Inject, Injectable } from '@nestjs/common';
import {
  EntityNotFoundDomainException,
  ForbiddenDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  RecipientOutput,
  toRecipientOutput,
} from '../mappers/recipient-output.mapper';
import {
  RECIPIENT_REPOSITORY_PORT,
  RecipientRepositoryPort,
} from '../ports/recipient-repository.port';

export interface UpdateRecipientInput {
  userId: string;
  recipientId: string;
  fullName?: string;
  phone?: string;
  addressLine?: string;
  municipality?: string;
  province?: string;
  deliveryNotes?: string | null;
}

@Injectable()
export class UpdateRecipientUseCase {
  constructor(
    @Inject(RECIPIENT_REPOSITORY_PORT)
    private readonly recipientRepository: RecipientRepositoryPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: UpdateRecipientInput): Promise<RecipientOutput> {
    const recipient = await this.recipientRepository.findById(input.recipientId);
    if (!recipient) {
      throw new EntityNotFoundDomainException('Recipient', input.recipientId);
    }
    if (recipient.userId !== input.userId) {
      throw new ForbiddenDomainException(
        'You are not allowed to access this recipient.',
      );
    }

    recipient.update({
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
