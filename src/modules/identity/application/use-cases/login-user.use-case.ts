import { Inject, Injectable } from '@nestjs/common';
import {
  ForbiddenDomainException,
  UnauthorizedDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { Email } from '../../../../shared/domain/value-objects/email.vo';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  ID_GENERATOR_PORT,
  IdGeneratorPort,
} from '../../../../shared/application/ports/id-generator.port';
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

export interface LoginUserInput {
  email: string;
  password: string;
}

export interface LoginUserOutput {
  user: UserSummaryOutput;
  tokens: PublicTokensOutput;
}

@Injectable()
export class LoginUserUseCase {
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
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: LoginUserInput): Promise<LoginUserOutput> {
    const email = Email.create(input.email);
    const user = await this.userRepository.findByEmail(email.value);
    if (!user) {
      throw new UnauthorizedDomainException('Invalid email or password.');
    }

    const passwordMatches = await this.passwordHasher.compare(
      input.password,
      user.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedDomainException('Invalid email or password.');
    }

    if (!user.isActive()) {
      throw new ForbiddenDomainException('User account is suspended.');
    }

    const tokens = await createSessionAndIssueTokens({
      subjectId: user.id,
      email: user.email.value,
      actorType: 'USER',
      sessionRepository: this.sessionRepository,
      tokenService: this.tokenService,
      cryptoToken: this.cryptoToken,
      idGenerator: this.idGenerator,
      clock: this.clock,
    });

    return {
      user: toUserSummary(user),
      tokens,
    };
  }
}
