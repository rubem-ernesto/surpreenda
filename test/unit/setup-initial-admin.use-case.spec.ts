import { ForbiddenDomainException } from '../../src/shared/domain/exceptions/domain.exception';
import { ClockPort } from '../../src/shared/application/ports/clock.port';
import { IdGeneratorPort } from '../../src/shared/application/ports/id-generator.port';
import { AdminRepositoryPort } from '../../src/modules/identity/application/ports/admin-repository.port';
import { AuthSessionRepositoryPort } from '../../src/modules/identity/application/ports/auth-session-repository.port';
import { CryptoTokenPort } from '../../src/modules/identity/application/ports/crypto-token.port';
import { PasswordHasherPort } from '../../src/modules/identity/application/ports/password-hasher.port';
import { TokenServicePort } from '../../src/modules/identity/application/ports/token-service.port';
import { SetupInitialAdminUseCase } from '../../src/modules/identity/application/use-cases/setup-initial-admin.use-case';
import { Admin, AdminRole } from '../../src/modules/identity/domain/entities/admin.entity';

describe('SetupInitialAdminUseCase', () => {
  const now = new Date('2026-12-04T08:00:00.000Z');

  function makeSut() {
    const admins: Admin[] = [];
    let counter = 0;

    const adminRepository: AdminRepositoryPort = {
      save: jest.fn(),
      count: jest.fn(async () => admins.length),
      countActiveSuperAdmins: jest.fn(async () => admins.length),
      createInitialSuperAdminIfEmpty: jest.fn(async (admin) => {
        if (admins.length > 0) {
          return false;
        }
        admins.push(admin);
        return true;
      }),
      findById: jest.fn(),
      findByEmail: jest.fn(),
      findMany: jest.fn(),
    };

    const sessionRepository: AuthSessionRepositoryPort = {
      save: jest.fn(),
      findById: jest.fn(),
      revokeAllForSubject: jest.fn(),
    };

    const passwordHasher: PasswordHasherPort = {
      hash: jest.fn(async (p) => `hashed:${p}`),
      compare: jest.fn(),
    };

    const tokenService: TokenServicePort = {
      issueTokenPair: jest.fn(async () => ({
        accessToken: 'admin-at',
        refreshToken: 'admin-rt',
        refreshExpiresAt: new Date(now.getTime() + 86400000),
      })),
      verifyAccessToken: jest.fn(),
      verifyRefreshToken: jest.fn(),
    };

    const cryptoToken: CryptoTokenPort = {
      generateOpaqueToken: jest.fn(),
      hash: jest.fn((t) => `sha256:${t}`),
      constantTimeEquals: jest.fn(),
    };

    const idGenerator: IdGeneratorPort = {
      generate: jest.fn(() => `id-${++counter}`),
    };

    const clock: ClockPort = {
      now: jest.fn(() => now),
    };

    const useCase = new SetupInitialAdminUseCase(
      adminRepository,
      sessionRepository,
      passwordHasher,
      tokenService,
      cryptoToken,
      idGenerator,
      clock,
    );

    return { useCase };
  }

  it('allows creating the first SUPER_ADMIN once and blocks any subsequent setup attempt', async () => {
    const { useCase } = makeSut();

    const first = await useCase.execute({
      email: 'first@surpreenda.ao',
      password: 'VeryStrongPassword123!',
      fullName: 'First Admin',
    });

    expect(first.admin.role).toBe(AdminRole.SUPER_ADMIN);
    expect(first.tokens.accessToken).toBe('admin-at');

    await expect(
      useCase.execute({
        email: 'second@surpreenda.ao',
        password: 'VeryStrongPassword123!',
        fullName: 'Second Attempt',
      }),
    ).rejects.toThrow(ForbiddenDomainException);
  });
});
