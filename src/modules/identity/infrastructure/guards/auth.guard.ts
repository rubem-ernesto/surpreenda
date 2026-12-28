import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Request } from 'express';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import { UnauthorizedDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  AUTH_SESSION_REPOSITORY_PORT,
  AuthSessionRepositoryPort,
} from '../../application/ports/auth-session-repository.port';
import {
  AccessTokenClaims,
  TOKEN_SERVICE_PORT,
  TokenServicePort,
} from '../../application/ports/token-service.port';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(TOKEN_SERVICE_PORT)
    private readonly tokenService: TokenServicePort,
    @Inject(AUTH_SESSION_REPOSITORY_PORT)
    private readonly sessionRepository: AuthSessionRepositoryPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { actor?: AccessTokenClaims }>();

    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedDomainException('Missing bearer authorization token.');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedDomainException('Missing bearer authorization token.');
    }

    const claims = await this.tokenService.verifyAccessToken(token);
    const session = await this.sessionRepository.findById(claims.sid);
    if (
      !session ||
      session.subjectId !== claims.sub ||
      session.actorType !== claims.actorType ||
      !session.isUsableAt(this.clock.now())
    ) {
      throw new UnauthorizedDomainException('Session has been revoked or expired.');
    }

    request.actor = claims;
    return true;
  }
}
