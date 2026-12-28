import { Inject, Injectable } from '@nestjs/common';
import {
  UnauthorizedDomainException,
  ValidationDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { Email } from '../../../../shared/domain/value-objects/email.vo';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  TRANSACTION_MANAGER_PORT,
  TransactionManagerPort,
} from '../../../../shared/application/ports/transaction-manager.port';
import { VerificationPurpose } from '../../domain/entities/verification-token.entity';
import {
  AUTH_SESSION_REPOSITORY_PORT,
  AuthSessionRepositoryPort,
} from '../ports/auth-session-repository.port';
import {
  CRYPTO_TOKEN_PORT,
  CryptoTokenPort,
} from '../ports/crypto-token.port';
import {
  PASSWORD_HASHER_PORT,
  PasswordHasherPort,
} from '../ports/password-hasher.port';
import {
  USER_REPOSITORY_PORT,
  UserRepositoryPort,
} from '../ports/user-repository.port';
import {
  VERIFICATION_TOKEN_REPOSITORY_PORT,
  VerificationTokenRepositoryPort,
} from '../ports/verification-token-repository.port';

export interface ConfirmPasswordResetInput {
  email: string;
  token: string;
  newPassword: string;
}

@Injectable()
export class ConfirmPasswordResetUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
    @Inject(VERIFICATION_TOKEN_REPOSITORY_PORT)
    private readonly tokenRepository: VerificationTokenRepositoryPort,
    @Inject(AUTH_SESSION_REPOSITORY_PORT)
    private readonly sessionRepository: AuthSessionRepositoryPort,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(CRYPTO_TOKEN_PORT)
    private readonly cryptoToken: CryptoTokenPort,
    @Inject(TRANSACTION_MANAGER_PORT)
    private readonly transactionManager: TransactionManagerPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: ConfirmPasswordResetInput): Promise<{ reset: true }> {
    if (input.newPassword.length < 8 || input.newPassword.length > 128) {
      throw new ValidationDomainException(
        'Password must be between 8 and 128 characters.',
        'INVALID_PASSWORD',
      );
    }

    const email = Email.create(input.email);
    const user = await this.userRepository.findByEmail(email.value);
    if (!user || !user.isActive()) {
      throw new UnauthorizedDomainException('Invalid or expired password reset token.');
    }

    const now = this.clock.now();
    const activeToken = await this.tokenRepository.findLatestActive(
      user.id,
      VerificationPurpose.PASSWORD_RESET,
    );
    if (!activeToken || !activeToken.isUsableAt(now)) {
      throw new UnauthorizedDomainException('Invalid or expired password reset token.');
    }

    const providedHash = this.cryptoToken.hash(input.token.trim());
    if (!this.cryptoToken.constantTimeEquals(providedHash, activeToken.tokenHash)) {
      throw new UnauthorizedDomainException('Invalid or expired password reset token.');
    }

    const nextPasswordHash = await this.passwordHasher.hash(input.newPassword);

    await this.transactionManager.run(async () => {
      activeToken.consume(now);
      user.changePasswordHash(nextPasswordHash, now);
      await this.tokenRepository.save(activeToken);
      await this.userRepository.save(user);
      await this.sessionRepository.revokeAllForSubject(user.id, 'USER', now);
    });

    return { reset: true };
  }
}
