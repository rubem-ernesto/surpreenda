import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  TRANSACTION_MANAGER_PORT,
  TransactionManagerPort,
} from '../../../../shared/application/ports/transaction-manager.port';
import { UserStatus } from '../../domain/entities/user.entity';
import {
  toUserSummary,
  UserSummaryOutput,
} from '../mappers/identity-output.mapper';
import {
  AUTH_SESSION_REPOSITORY_PORT,
  AuthSessionRepositoryPort,
} from '../ports/auth-session-repository.port';
import {
  USER_REPOSITORY_PORT,
  UserRepositoryPort,
} from '../ports/user-repository.port';

@Injectable()
export class UpdateUserStatusUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
    @Inject(AUTH_SESSION_REPOSITORY_PORT)
    private readonly sessionRepository: AuthSessionRepositoryPort,
    @Inject(TRANSACTION_MANAGER_PORT)
    private readonly transactionManager: TransactionManagerPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(params: {
    userId: string;
    status: UserStatus;
  }): Promise<UserSummaryOutput> {
    const now = this.clock.now();

    const updated = await this.transactionManager.run(async () => {
      const user = await this.userRepository.findById(params.userId);
      if (!user) {
        throw new EntityNotFoundDomainException('User', params.userId);
      }

      user.setStatus(params.status, now);
      await this.userRepository.save(user);

      if (params.status === UserStatus.SUSPENDED) {
        await this.sessionRepository.revokeAllForSubject(user.id, 'USER', now);
      }

      return user;
    });

    return toUserSummary(updated);
  }
}
