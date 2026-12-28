import { Inject, Injectable } from '@nestjs/common';
import {
  EntityNotFoundDomainException,
  UnauthorizedDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  TRANSACTION_MANAGER_PORT,
  TransactionManagerPort,
} from '../../../../shared/application/ports/transaction-manager.port';
import { VerificationPurpose } from '../../domain/entities/verification-token.entity';
import {
  toUserSummary,
  UserSummaryOutput,
} from '../mappers/identity-output.mapper';
import {
  CRYPTO_TOKEN_PORT,
  CryptoTokenPort,
} from '../ports/crypto-token.port';
import {
  USER_REPOSITORY_PORT,
  UserRepositoryPort,
} from '../ports/user-repository.port';
import {
  VERIFICATION_TOKEN_REPOSITORY_PORT,
  VerificationTokenRepositoryPort,
} from '../ports/verification-token-repository.port';
import { ContactChannel } from './request-contact-verification.use-case';

@Injectable()
export class ConfirmContactVerificationUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
    @Inject(VERIFICATION_TOKEN_REPOSITORY_PORT)
    private readonly tokenRepository: VerificationTokenRepositoryPort,
    @Inject(CRYPTO_TOKEN_PORT)
    private readonly cryptoToken: CryptoTokenPort,
    @Inject(TRANSACTION_MANAGER_PORT)
    private readonly transactionManager: TransactionManagerPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(params: {
    userId: string;
    channel: ContactChannel;
    token: string;
  }): Promise<UserSummaryOutput> {
    const user = await this.userRepository.findById(params.userId);
    if (!user) {
      throw new EntityNotFoundDomainException('User', params.userId);
    }

    const purpose =
      params.channel === 'EMAIL'
        ? VerificationPurpose.EMAIL_VERIFICATION
        : VerificationPurpose.PHONE_VERIFICATION;
    const currentTarget =
      params.channel === 'EMAIL' ? user.email.value : user.phone;

    const now = this.clock.now();
    const activeToken = await this.tokenRepository.findLatestActive(user.id, purpose);
    if (
      !activeToken ||
      !activeToken.isUsableAt(now) ||
      activeToken.channelTarget !== currentTarget
    ) {
      throw new UnauthorizedDomainException('Invalid or expired verification token.');
    }

    const providedHash = this.cryptoToken.hash(params.token.trim());
    if (!this.cryptoToken.constantTimeEquals(providedHash, activeToken.tokenHash)) {
      throw new UnauthorizedDomainException('Invalid or expired verification token.');
    }

    await this.transactionManager.run(async () => {
      activeToken.consume(now);
      if (params.channel === 'EMAIL') {
        user.markEmailVerified(now);
      } else {
        user.markPhoneVerified(now);
      }
      await this.tokenRepository.save(activeToken);
      await this.userRepository.save(user);
    });

    return toUserSummary(user);
  }
}
