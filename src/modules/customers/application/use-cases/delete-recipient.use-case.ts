import { Inject, Injectable } from '@nestjs/common';
import {
  EntityNotFoundDomainException,
  ForbiddenDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import {
  RECIPIENT_REPOSITORY_PORT,
  RecipientRepositoryPort,
} from '../ports/recipient-repository.port';

@Injectable()
export class DeleteRecipientUseCase {
  constructor(
    @Inject(RECIPIENT_REPOSITORY_PORT)
    private readonly recipientRepository: RecipientRepositoryPort,
  ) {}

  public async execute(userId: string, recipientId: string): Promise<{ deleted: true }> {
    const recipient = await this.recipientRepository.findById(recipientId);
    if (!recipient) {
      throw new EntityNotFoundDomainException('Recipient', recipientId);
    }
    if (recipient.userId !== userId) {
      throw new ForbiddenDomainException(
        'You are not allowed to delete this recipient.',
      );
    }

    await this.recipientRepository.deleteById(recipientId);
    return { deleted: true };
  }
}
