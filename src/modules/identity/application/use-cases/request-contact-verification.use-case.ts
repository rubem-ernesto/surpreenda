import { Inject, Injectable } from '@nestjs/common';
import {
  EntityNotFoundDomainException,
  ValidationDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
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

export type ContactChannel = 'EMAIL' | 'PHONE';

@Injectable()
export class RequestContactVerificationUseCase {
  private static readonly VERIFICATION_TTL_MINUTES = 15;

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

  public async execute(params: {
    userId: string;
    channel: ContactChannel;
  }): Promise<{ sent: true; channel: ContactChannel }> {
    const user = await this.userRepository.findById(params.userId);
    if (!user) {
      throw new EntityNotFoundDomainException('User', params.userId);
    }

    const target =
      params.channel === 'EMAIL' ? user.email.value : user.phone;
    if (!target) {
      throw new ValidationDomainException(
        'Phone number must be set on the account before requesting verification.',
        'PHONE_NOT_CONFIGURED',
      );
    }

    const purpose =
      params.channel === 'EMAIL'
        ? VerificationPurpose.EMAIL_VERIFICATION
        : VerificationPurpose.PHONE_VERIFICATION;

    const now = this.clock.now();
    const expiresAt = new Date(
      now.getTime() + RequestContactVerificationUseCase.VERIFICATION_TTL_MINUTES * 60 * 1000,
    );
    const opaqueToken = this.cryptoToken.generateOpaqueToken(16);
    const tokenHash = this.cryptoToken.hash(opaqueToken);

    const verificationToken = VerificationToken.createNew({
      id: this.idGenerator.generate(),
      userId: user.id,
      purpose,
      channelTarget: target,
      tokenHash,
      expiresAt,
      now,
    });

    await this.transactionManager.run(async () => {
      await this.tokenRepository.invalidateAllActive(user.id, purpose, now);
      await this.tokenRepository.save(verificationToken);
    });

    await this.emailSender.sendContactVerification({
      channel: params.channel,
      target,
      fullName: user.fullName,
      token: opaqueToken,
      expiresInMinutes: RequestContactVerificationUseCase.VERIFICATION_TTL_MINUTES,
    });

    return { sent: true, channel: params.channel };
  }
}
