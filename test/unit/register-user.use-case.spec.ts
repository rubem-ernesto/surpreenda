import {
  ConflictDomainException,
  ValidationDomainException,
} from '../../src/shared/domain/exceptions/domain.exception';
import { ClockPort } from '../../src/shared/application/ports/clock.port';
import { IdGeneratorPort } from '../../src/shared/application/ports/id-generator.port';
import { TransactionManagerPort } from '../../src/shared/application/ports/transaction-manager.port';
import { AuthSessionRepositoryPort } from '../../src/modules/identity/application/ports/auth-session-repository.port';
import { CryptoTokenPort } from '../../src/modules/identity/application/ports/crypto-token.port';
import { PasswordHasherPort } from '../../src/modules/identity/application/ports/password-hasher.port';
import { TokenServicePort } from '../../src/modules/identity/application/ports/token-service.port';
import { UserRepositoryPort } from '../../src/modules/identity/application/ports/user-repository.port';
import { RegisterUserUseCase } from '../../src/modules/identity/application/use-cases/register-user.use-case';
import { AuthSession } from '../../src/modules/identity/domain/entities/auth-session.entity';
import { User } from '../../src/modules/identity/domain/entities/user.entity';

describe('RegisterUserUseCase', () => {
  const now = new Date('2026-12-04T00:00:00.000Z');

  function makeSut() {
    const users = new Map<string, User>();
    const sessions = new Map<string, AuthSession>();
    let idCounter = 0;

    const userRepository: UserRepositoryPort = {
      save: jest.fn(async (user) => {
        users.set(user.email.value, user);
      }),
      findById: jest.fn(async (id) => {
        return [...users.values()].find((u) => u.id === id) ?? null;
      }),
      findByEmail: jest.fn(async (email) => users.get(email) ?? null),
      findMany: jest.fn(),
    };

    const sessionRepository: AuthSessionRepositoryPort = {
      save: jest.fn(async (session) => {
        sessions.set(session.id, session);
      }),
      findById: jest.fn(async (id) => sessions.get(id) ?? null),
      revokeAllForSubject: jest.fn(),
    };

    const passwordHasher: PasswordHasherPort = {
      hash: jest.fn(async (plain) => `hashed:${plain}`),
      compare: jest.fn(),
    };

    const tokenService: TokenServicePort = {
      issueTokenPair: jest.fn(async () => ({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        refreshExpiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
      })),
      verifyAccessToken: jest.fn(),
      verifyRefreshToken: jest.fn(),
    };

    const cryptoToken: CryptoTokenPort = {
      generateOpaqueToken: jest.fn(() => 'opaque'),
      hash: jest.fn((t) => `sha256:${t}`),
      constantTimeEquals: jest.fn((a, b) => a === b),
    };

    const transactionManager: TransactionManagerPort = {
      run: jest.fn(async (work) => work()),
    };

    const idGenerator: IdGeneratorPort = {
      generate: jest.fn(() => `uuid-${++idCounter}`),
    };

    const clock: ClockPort = {
      now: jest.fn(() => now),
    };

    const useCase = new RegisterUserUseCase(
      userRepository,
      sessionRepository,
      passwordHasher,
      tokenService,
      cryptoToken,
      transactionManager,
      idGenerator,
      clock,
    );

    return { useCase, userRepository, sessionRepository, tokenService };
  }

  it('registers a customer user, creates a session, and issues USER tokens', async () => {
    const { useCase, userRepository, sessionRepository, tokenService } = makeSut();

    const result = await useCase.execute({
      email: 'Maria@Example.com',
      password: 'StrongPassword123',
      fullName: 'Maria Silva',
      phone: '+244923000111',
    });

    expect(result.user.id).toBe('uuid-1');
    expect(result.user.email).toBe('maria@example.com');
    expect(result.tokens.accessToken).toBe('access-token');
    expect(result.tokens.refreshToken).toBe('refresh-token');
    expect(userRepository.save).toHaveBeenCalledTimes(1);
    expect(sessionRepository.save).toHaveBeenCalledTimes(1);
    expect(tokenService.issueTokenPair).toHaveBeenCalledWith({
      sub: 'uuid-1',
      email: 'maria@example.com',
      actorType: 'USER',
      role: undefined,
      sid: 'uuid-2',
    });
  });

  it('rejects duplicate email registration', async () => {
    const { useCase } = makeSut();

    await useCase.execute({
      email: 'maria@example.com',
      password: 'StrongPassword123',
      fullName: 'Maria Silva',
    });

    await expect(
      useCase.execute({
        email: 'MARIA@example.com',
        password: 'AnotherPassword123',
        fullName: 'Maria Duplicada',
      }),
    ).rejects.toThrow(ConflictDomainException);
  });

  it('rejects short passwords', async () => {
    const { useCase } = makeSut();

    await expect(
      useCase.execute({
        email: 'maria@example.com',
        password: 'short',
        fullName: 'Maria Silva',
      }),
    ).rejects.toThrow(ValidationDomainException);
  });
});
