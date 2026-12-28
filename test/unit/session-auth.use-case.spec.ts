import { UnauthorizedDomainException } from '../../src/shared/domain/exceptions/domain.exception';
import { ClockPort } from '../../src/shared/application/ports/clock.port';
import { AdminRepositoryPort } from '../../src/modules/identity/application/ports/admin-repository.port';
import { AuthSessionRepositoryPort } from '../../src/modules/identity/application/ports/auth-session-repository.port';
import { CryptoTokenPort } from '../../src/modules/identity/application/ports/crypto-token.port';
import { TokenServicePort } from '../../src/modules/identity/application/ports/token-service.port';
import { UserRepositoryPort } from '../../src/modules/identity/application/ports/user-repository.port';
import { LogoutUseCase } from '../../src/modules/identity/application/use-cases/logout.use-case';
import { RefreshSessionUseCase } from '../../src/modules/identity/application/use-cases/refresh-session.use-case';
import { AuthSession } from '../../src/modules/identity/domain/entities/auth-session.entity';
import { User } from '../../src/modules/identity/domain/entities/user.entity';

describe('RefreshSessionUseCase & LogoutUseCase', () => {
  const now = new Date('2026-12-04T08:00:00.000Z');
  const future = new Date('2026-12-11T08:00:00.000Z');

  function makeSut() {
    const user = User.createNew({
      id: 'user-1',
      email: 'user@example.com',
      fullName: 'Maria Silva',
      passwordHash: 'hash',
      now,
    });

    const session = AuthSession.createNew({
      id: 'sid-1',
      subjectId: 'user-1',
      actorType: 'USER',
      refreshTokenHash: 'sha256:rt-1',
      expiresAt: future,
      now,
    });

    const sessions = new Map<string, AuthSession>([[session.id, session]]);

    const userRepository: UserRepositoryPort = {
      save: jest.fn(),
      findById: jest.fn(async (id) => (id === 'user-1' ? user : null)),
      findByEmail: jest.fn(),
      findMany: jest.fn(),
    };

    const adminRepository = {} as AdminRepositoryPort;

    const sessionRepository: AuthSessionRepositoryPort = {
      save: jest.fn(async (s) => {
        sessions.set(s.id, s);
      }),
      findById: jest.fn(async (id) => sessions.get(id) ?? null),
      revokeAllForSubject: jest.fn(async (subjectId, actorType, revokedAt) => {
        for (const s of sessions.values()) {
          if (s.subjectId === subjectId && s.actorType === actorType) {
            s.revoke(revokedAt);
          }
        }
      }),
    };

    const tokenService: TokenServicePort = {
      issueTokenPair: jest.fn(async () => ({
        accessToken: 'at-2',
        refreshToken: 'rt-2',
        refreshExpiresAt: future,
      })),
      verifyAccessToken: jest.fn(),
      verifyRefreshToken: jest.fn(async () => ({
        sub: 'user-1',
        actorType: 'USER' as const,
        sid: 'sid-1',
      })),
    };

    const cryptoToken: CryptoTokenPort = {
      generateOpaqueToken: jest.fn(),
      hash: jest.fn((t) => `sha256:${t}`),
      constantTimeEquals: jest.fn((a, b) => a === b),
    };

    const clock: ClockPort = {
      now: jest.fn(() => now),
    };

    const refreshUseCase = new RefreshSessionUseCase(
      userRepository,
      adminRepository,
      sessionRepository,
      tokenService,
      cryptoToken,
      clock,
    );

    const logoutUseCase = new LogoutUseCase(sessionRepository, clock);

    return { refreshUseCase, logoutUseCase, session };
  }

  it('rotates refresh token on valid refresh', async () => {
    const { refreshUseCase, session } = makeSut();

    const tokens = await refreshUseCase.execute({
      refreshToken: 'rt-1',
      expectedActorType: 'USER',
    });

    expect(tokens).toEqual({ accessToken: 'at-2', refreshToken: 'rt-2' });
    expect(session.refreshTokenHash).toBe('sha256:rt-2');
  });

  it('revokes session immediately on refresh token reuse detection', async () => {
    const { refreshUseCase, session } = makeSut();

    await expect(
      refreshUseCase.execute({
        refreshToken: 'stale-rt',
        expectedActorType: 'USER',
      }),
    ).rejects.toThrow(UnauthorizedDomainException);

    expect(session.revokedAt).toEqual(now);
  });

  it('revokes session on logout and rejects subsequent refresh', async () => {
    const { refreshUseCase, logoutUseCase, session } = makeSut();

    await logoutUseCase.execute({
      subjectId: 'user-1',
      actorType: 'USER',
      sessionId: 'sid-1',
    });

    expect(session.revokedAt).toEqual(now);

    await expect(
      refreshUseCase.execute({
        refreshToken: 'rt-1',
        expectedActorType: 'USER',
      }),
    ).rejects.toThrow(UnauthorizedDomainException);
  });
});
