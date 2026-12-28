import { Inject, Injectable } from '@nestjs/common';
import { Email } from '../../../../shared/domain/value-objects/email.vo';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  ID_GENERATOR_PORT,
  IdGeneratorPort,
} from '../../../../shared/application/ports/id-generator.port';
import {
  TRANSACTION_MANAGER_PORT,
  TransactionManagerPort,
} from '../../../../shared/application/ports/transaction-manager.port';
import {
  VerificationPurpose,
  VerificationToken,
} from '../../domain/entities/verification-token.entity';
import {
  CRYPTO_TOKEN_PORT,
  CryptoTokenPort,
} from '../ports/crypto-token.port';
import {
  EMAIL_SENDER_PORT,
  EmailSenderPort,
} from '../ports/email-sender.port';
import {
  USER_REPOSITORY_PORT,
  UserRepositoryPort,
} from '../ports/user-repository.port';
import {
  VERIFICATION_TOKEN_REPOSITORY_PORT,
  VerificationTokenRepositoryPort,
} from '../ports/verification-token-repository.port';

@Injectable()
export class RequestPasswordResetUseCase {
  private static readonly RESET_TTL_MINUTES = 30;

  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
    @Inject(VERIFICATION_TOKEN_REPOSITORY_PORT)
    private readonly tokenRepository: VerificationTokenRepositoryPort,
    @Inject(CRYPTO_TOKEN_PORT)
    private readonly cryptoToken: CryptoTokenPort,
    @Inject(EMAIL_SENDER_PORT)
    private readonly emailSender: EmailSenderPort,
    @Inject(TRANSACTION_MANAGER_PORT)
    private readonly transactionManager: TransactionManagerPort,
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(rawEmail: string): Promise<{ accepted: true }> {
    const email = Email.create(rawEmail);
    const user = await this.userRepository.findByEmail(email.value);

    // Always return generic acceptance to prevent account enumeration.
    if (!user || !user.isActive()) {
      return { accepted: true };
    }

    const now = this.clock.now();
    const expiresAt = new Date(
      now.getTime() + RequestPasswordResetUseCase.RESET_TTL_MINUTES * 60 * 1000,
    );
    const opaqueToken = this.cryptoToken.generateOpaqueToken(24);
    const tokenHash = this.cryptoToken.hash(opaqueToken);

    const verificationToken = VerificationToken.createNew({
      id: this.idGenerator.generate(),
      userId: user.id,
      purpose: VerificationPurpose.PASSWORD_RESET,
      channelTarget: user.email.value,
      tokenHash,
      expiresAt,
      now,
    });

    await this.transactionManager.run(async () => {
      await this.tokenRepository.invalidateAllActive(
        user.id,
        VerificationPurpose.PASSWORD_RESET,
        now,
      );
      await this.tokenRepository.save(verificationToken);
    });

    await this.emailSender.sendPasswordReset({
      toEmail: user.email.value,
      fullName: user.fullName,
      token: opaqueToken,
      expiresInMinutes: RequestPasswordResetUseCase.RESET_TTL_MINUTES,
    });

    return { accepted: true };
  }
}
