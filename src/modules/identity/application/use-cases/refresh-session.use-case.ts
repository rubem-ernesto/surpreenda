import { Inject, Injectable } from '@nestjs/common';
import {
  ForbiddenDomainException,
  UnauthorizedDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import { AdminRole } from '../../domain/entities/admin.entity';
import { PublicTokensOutput } from '../mappers/identity-output.mapper';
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
  ActorType,
  TOKEN_SERVICE_PORT,
  TokenServicePort,
} from '../ports/token-service.port';
import {
  USER_REPOSITORY_PORT,
  UserRepositoryPort,
} from '../ports/user-repository.port';

export interface RefreshSessionInput {
  refreshToken: string;
  expectedActorType: ActorType;
}

@Injectable()
export class RefreshSessionUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
    @Inject(ADMIN_REPOSITORY_PORT)
    private readonly adminRepository: AdminRepositoryPort,
    @Inject(AUTH_SESSION_REPOSITORY_PORT)
    private readonly sessionRepository: AuthSessionRepositoryPort,
    @Inject(TOKEN_SERVICE_PORT)
    private readonly tokenService: TokenServicePort,
    @Inject(CRYPTO_TOKEN_PORT)
    private readonly cryptoToken: CryptoTokenPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: RefreshSessionInput): Promise<PublicTokensOutput> {
    const claims = await this.tokenService.verifyRefreshToken(input.refreshToken);
    if (claims.actorType !== input.expectedActorType) {
      throw new ForbiddenDomainException(
        'Refresh token does not match the requested actor type.',
      );
    }

    const now = this.clock.now();
    const session = await this.sessionRepository.findById(claims.sid);
    if (!session || session.subjectId !== claims.sub || session.actorType !== claims.actorType) {
      throw new UnauthorizedDomainException('Session is invalid.');
    }

    if (!session.isUsableAt(now)) {
      throw new UnauthorizedDomainException('Session has been revoked or expired.');
    }

    const presentedHash = this.cryptoToken.hash(input.refreshToken);
    if (!this.cryptoToken.constantTimeEquals(presentedHash, session.refreshTokenHash)) {
      // Refresh token reuse detected: revoke the session immediately.
      session.revoke(now);
      await this.sessionRepository.save(session);
      throw new UnauthorizedDomainException('Refresh token reuse detected; session revoked.');
    }

    const subject = await this.loadActiveSubject(claims.sub, claims.actorType);

    const newPair = await this.tokenService.issueTokenPair({
      sub: claims.sub,
      email: subject.email,
      actorType: claims.actorType,
      role: subject.role,
      sid: session.id,
    });

    session.rotate(
      this.cryptoToken.hash(newPair.refreshToken),
      newPair.refreshExpiresAt,
      now,
    );
    await this.sessionRepository.save(session);

    return {
      accessToken: newPair.accessToken,
      refreshToken: newPair.refreshToken,
    };
  }

  private async loadActiveSubject(
    subjectId: string,
    actorType: ActorType,
  ): Promise<{ email: string; role?: AdminRole }> {
    if (actorType === 'USER') {
      const user = await this.userRepository.findById(subjectId);
      if (!user || !user.isActive()) {
        throw new ForbiddenDomainException('User account is unavailable.');
      }
      return { email: user.email.value };
    }

    const admin = await this.adminRepository.findById(subjectId);
    if (!admin || !admin.isActive()) {
      throw new ForbiddenDomainException('Admin account is unavailable.');
    }
    return { email: admin.email.value, role: admin.role };
  }
}
