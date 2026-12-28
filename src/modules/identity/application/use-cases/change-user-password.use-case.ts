import { Inject, Injectable } from '@nestjs/common';
import {
  EntityNotFoundDomainException,
  UnauthorizedDomainException,
  ValidationDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  TRANSACTION_MANAGER_PORT,
  TransactionManagerPort,
} from '../../../../shared/application/ports/transaction-manager.port';
import {
  AUTH_SESSION_REPOSITORY_PORT,
  AuthSessionRepositoryPort,
} from '../ports/auth-session-repository.port';
import {
  PASSWORD_HASHER_PORT,
  PasswordHasherPort,
} from '../ports/password-hasher.port';
import {
  USER_REPOSITORY_PORT,
  UserRepositoryPort,
} from '../ports/user-repository.port';

export interface ChangeUserPasswordInput {
  userId: string;
  currentPassword: string;
  newPassword: string;
}

@Injectable()
export class ChangeUserPasswordUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
    @Inject(AUTH_SESSION_REPOSITORY_PORT)
    private readonly sessionRepository: AuthSessionRepositoryPort,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(TRANSACTION_MANAGER_PORT)
    private readonly transactionManager: TransactionManagerPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(
    input: ChangeUserPasswordInput,
  ): Promise<{ changed: true }> {
    if (input.newPassword.length < 8 || input.newPassword.length > 128) {
      throw new ValidationDomainException(
        'Password must be between 8 and 128 characters.',
        'INVALID_PASSWORD',
      );
    }

    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new EntityNotFoundDomainException('User', input.userId);
    }

    const matches = await this.passwordHasher.compare(
      input.currentPassword,
      user.passwordHash,
    );
    if (!matches) {
      throw new UnauthorizedDomainException(
        'Current password is incorrect.',
        'INVALID_CURRENT_PASSWORD',
      );
    }

    const nextHash = await this.passwordHasher.hash(input.newPassword);
    const now = this.clock.now();

    await this.transactionManager.run(async () => {
      user.changePasswordHash(nextHash, now);
      await this.userRepository.save(user);
      await this.sessionRepository.revokeAllForSubject(user.id, 'USER', now);
    });

    return { changed: true };
  }
}
