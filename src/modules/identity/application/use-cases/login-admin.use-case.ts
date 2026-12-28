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
  AdminSummaryOutput,
  PublicTokensOutput,
  toAdminSummary,
} from '../mappers/identity-output.mapper';
import {
  ADMIN_REPOSITORY_PORT,
  AdminRepositoryPort,
} from '../ports/admin-repository.port';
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

export interface LoginAdminInput {
  email: string;
  password: string;
}

export interface LoginAdminOutput {
  admin: AdminSummaryOutput;
  tokens: PublicTokensOutput;
}

@Injectable()
export class LoginAdminUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY_PORT)
    private readonly adminRepository: AdminRepositoryPort,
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

  public async execute(input: LoginAdminInput): Promise<LoginAdminOutput> {
    const email = Email.create(input.email);
    const admin = await this.adminRepository.findByEmail(email.value);
    if (!admin) {
      throw new UnauthorizedDomainException('Invalid email or password.');
    }

    const passwordMatches = await this.passwordHasher.compare(
      input.password,
      admin.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedDomainException('Invalid email or password.');
    }

    if (!admin.isActive()) {
      throw new ForbiddenDomainException('Admin account is suspended.');
    }

    const tokens = await createSessionAndIssueTokens({
      subjectId: admin.id,
      email: admin.email.value,
      actorType: 'ADMIN',
      role: admin.role,
      sessionRepository: this.sessionRepository,
      tokenService: this.tokenService,
      cryptoToken: this.cryptoToken,
      idGenerator: this.idGenerator,
      clock: this.clock,
    });

    return {
      admin: toAdminSummary(admin),
      tokens,
    };
  }
}
