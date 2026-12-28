import { Inject, Injectable } from '@nestjs/common';
import {
  ForbiddenDomainException,
  ValidationDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { Email } from '../../../../shared/domain/value-objects/email.vo';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  ID_GENERATOR_PORT,
  IdGeneratorPort,
} from '../../../../shared/application/ports/id-generator.port';
import { Admin, AdminRole } from '../../domain/entities/admin.entity';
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

export interface SetupInitialAdminInput {
  email: string;
  password: string;
  fullName: string;
}

export interface SetupInitialAdminOutput {
  admin: AdminSummaryOutput;
  tokens: PublicTokensOutput;
}

@Injectable()
export class SetupInitialAdminUseCase {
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

  public async execute(
    input: SetupInitialAdminInput,
  ): Promise<SetupInitialAdminOutput> {
    if (input.password.length < 10 || input.password.length > 128) {
      throw new ValidationDomainException(
        'Admin password must be between 10 and 128 characters.',
        'INVALID_PASSWORD',
      );
    }

    const email = Email.create(input.email);
    const passwordHash = await this.passwordHasher.hash(input.password);
    const admin = Admin.createNew({
      id: this.idGenerator.generate(),
      email: email.value,
      fullName: input.fullName,
      passwordHash,
      role: AdminRole.SUPER_ADMIN,
      now: this.clock.now(),
    });

    const created = await this.adminRepository.createInitialSuperAdminIfEmpty(admin);
    if (!created) {
      throw new ForbiddenDomainException(
        'Initial administrator has already been created. New administrators must be added by an existing administrator.',
        'INITIAL_ADMIN_ALREADY_EXISTS',
      );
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
