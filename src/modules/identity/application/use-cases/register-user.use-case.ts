import { Inject, Injectable } from '@nestjs/common';
import {
  ConflictDomainException,
  ValidationDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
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
import { User } from '../../domain/entities/user.entity';
import { createSessionAndIssueTokens } from '../helpers/session-token.helper';
import {
  PublicTokensOutput,
  toUserSummary,
  UserSummaryOutput,
} from '../mappers/identity-output.mapper';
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
  TOKEN_SERVICE_PORT,
  TokenServicePort,
} from '../ports/token-service.port';
import {
  USER_REPOSITORY_PORT,
  UserRepositoryPort,
} from '../ports/user-repository.port';

export { UserSummaryOutput };

export interface RegisterUserInput {
  email: string;
  password: string;
  fullName: string;
  phone?: string | null;
}

export interface RegisterUserOutput {
  user: UserSummaryOutput;
  tokens: PublicTokensOutput;
}

@Injectable()
export class RegisterUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
    @Inject(AUTH_SESSION_REPOSITORY_PORT)
    private readonly sessionRepository: AuthSessionRepositoryPort,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(TOKEN_SERVICE_PORT)
    private readonly tokenService: TokenServicePort,
    @Inject(CRYPTO_TOKEN_PORT)
    private readonly cryptoToken: CryptoTokenPort,
    @Inject(TRANSACTION_MANAGER_PORT)
    private readonly transactionManager: TransactionManagerPort,
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: RegisterUserInput): Promise<RegisterUserOutput> {
    if (input.password.length < 8 || input.password.length > 128) {
      throw new ValidationDomainException(
        'Password must be between 8 and 128 characters.',
        'INVALID_PASSWORD',
      );
    }

    const email = Email.create(input.email);
    const existing = await this.userRepository.findByEmail(email.value);
    if (existing) {
      throw new ConflictDomainException(
        'An account with this email already exists.',
        'USER_EMAIL_ALREADY_EXISTS',
      );
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = User.createNew({
      id: this.idGenerator.generate(),
      email: email.value,
      phone: input.phone ?? null,
      fullName: input.fullName,
      passwordHash,
      now: this.clock.now(),
    });

    const tokens = await this.transactionManager.run(async () => {
      await this.userRepository.save(user);
      return createSessionAndIssueTokens({
        subjectId: user.id,
        email: user.email.value,
        actorType: 'USER',
        sessionRepository: this.sessionRepository,
        tokenService: this.tokenService,
        cryptoToken: this.cryptoToken,
        idGenerator: this.idGenerator,
        clock: this.clock,
      });
    });

    return {
      user: toUserSummary(user),
      tokens,
    };
  }
}
