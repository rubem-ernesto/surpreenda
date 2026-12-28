import { ForbiddenDomainException } from '../../src/shared/domain/exceptions/domain.exception';
import { ClockPort } from '../../src/shared/application/ports/clock.port';
import { IdGeneratorPort } from '../../src/shared/application/ports/id-generator.port';
import { RecipientRepositoryPort } from '../../src/modules/customers/application/ports/recipient-repository.port';
import { CreateRecipientUseCase } from '../../src/modules/customers/application/use-cases/create-recipient.use-case';
import { UpdateRecipientUseCase } from '../../src/modules/customers/application/use-cases/update-recipient.use-case';
import { Recipient } from '../../src/modules/customers/domain/entities/recipient.entity';

describe('Recipients Use Cases', () => {
  const now = new Date('2026-12-04T09:00:00.000Z');

  function makeSut() {
    const store = new Map<string, Recipient>();
    let counter = 0;

    const recipientRepository: RecipientRepositoryPort = {
      save: jest.fn(async (recipient) => {
        store.set(recipient.id, recipient);
      }),
      findById: jest.fn(async (id) => store.get(id) ?? null),
      findManyByUserId: jest.fn(),
      deleteById: jest.fn(),
    };

    const idGenerator: IdGeneratorPort = {
      generate: jest.fn(() => `rec-${++counter}`),
    };

    const clock: ClockPort = {
      now: jest.fn(() => now),
    };

    return {
      createUseCase: new CreateRecipientUseCase(
        recipientRepository,
        idGenerator,
        clock,
      ),
      updateUseCase: new UpdateRecipientUseCase(recipientRepository, clock),
    };
  }

  it('creates a recipient and enforces ownership on update', async () => {
    const { createUseCase, updateUseCase } = makeSut();

    const created = await createUseCase.execute({
      userId: 'user-1',
      fullName: 'Ana Paula',
      phone: '+244923444555',
      addressLine: 'Rua Direita da Samba, nº 12',
      municipality: 'Luanda',
      province: 'Luanda',
      deliveryNotes: 'Ligar antes.',
    });

    expect(created.id).toBe('rec-1');
    expect(created.province).toBe('Luanda');

    await expect(
      updateUseCase.execute({
        userId: 'other-user',
        recipientId: created.id,
        fullName: 'Hacked Name',
      }),
    ).rejects.toThrow(ForbiddenDomainException);
  });
});
