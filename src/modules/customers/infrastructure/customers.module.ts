import { Module } from '@nestjs/common';
import { IdentityModule } from '../../identity/infrastructure/identity.module';
import { PrismaRecipientRepositoryAdapter } from '../adapters/prisma-recipient-repository.adapter';
import { RECIPIENT_REPOSITORY_PORT } from '../application/ports/recipient-repository.port';
import { CreateRecipientUseCase } from '../application/use-cases/create-recipient.use-case';
import { DeleteRecipientUseCase } from '../application/use-cases/delete-recipient.use-case';
import { ListMyRecipientsUseCase } from '../application/use-cases/list-my-recipients.use-case';
import { UpdateRecipientUseCase } from '../application/use-cases/update-recipient.use-case';
import { RecipientsController } from '../presentation/controllers/recipients.controller';

@Module({
  imports: [IdentityModule],
  controllers: [RecipientsController],
  providers: [
    { provide: RECIPIENT_REPOSITORY_PORT, useClass: PrismaRecipientRepositoryAdapter },
    CreateRecipientUseCase,
    ListMyRecipientsUseCase,
    UpdateRecipientUseCase,
    DeleteRecipientUseCase,
  ],
  exports: [RECIPIENT_REPOSITORY_PORT],
})
export class CustomersModule {}
