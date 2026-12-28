import { Inject, Injectable } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import {
  APP_CONFIG_PORT,
  AppConfigPort,
} from '../../../shared/application/ports/app-config.port';
import { UnauthorizedDomainException } from '../../../shared/domain/exceptions/domain.exception';
import {
  AccessTokenClaims,
  AuthTokenPair,
  RefreshTokenClaims,
  TokenServicePort,
} from '../application/ports/token-service.port';

interface JwtRawPayload extends jwt.JwtPayload {
  email?: string;
  actorType?: 'USER' | 'ADMIN';
  role?: AccessTokenClaims['role'];
  sid?: string;
  tokenKind?: 'access' | 'refresh';
}

@Injectable()
export class JwtTokenAdapter implements TokenServicePort {
  constructor(
    @Inject(APP_CONFIG_PORT)
    private readonly config: AppConfigPort,
  ) {}

  public async issueTokenPair(claims: AccessTokenClaims): Promise<AuthTokenPair> {
    const accessToken = jwt.sign(
      {
        email: claims.email,
        actorType: claims.actorType,
        role: claims.role,
        sid: claims.sid,
        tokenKind: 'access',
      },
      this.config.jwtAccessSecret,
      {
        subject: claims.sub,
        expiresIn: this.config.jwtAccessExpiresIn as jwt.SignOptions['expiresIn'],
      },
    );

    const refreshToken = jwt.sign(
      {
        actorType: claims.actorType,
        sid: claims.sid,
        tokenKind: 'refresh',
      },
      this.config.jwtRefreshSecret,
      {
        subject: claims.sub,
        expiresIn: this.config.jwtRefreshExpiresIn as jwt.SignOptions['expiresIn'],
      },
    );

    const decodedRefresh = jwt.decode(refreshToken) as jwt.JwtPayload | null;
    const refreshExpiresAt = decodedRefresh?.exp
      ? new Date(decodedRefresh.exp * 1000)
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    return { accessToken, refreshToken, refreshExpiresAt };
  }

  public async verifyAccessToken(token: string): Promise<AccessTokenClaims> {
    try {
      const decoded = jwt.verify(
        token,
        this.config.jwtAccessSecret,
      ) as JwtRawPayload;

      if (
        !decoded.sub ||
        !decoded.email ||
        !decoded.sid ||
        (decoded.actorType !== 'USER' && decoded.actorType !== 'ADMIN') ||
        decoded.tokenKind !== 'access'
      ) {
        throw new UnauthorizedDomainException('Invalid access token payload.');
      }

      return {
        sub: decoded.sub,
        email: decoded.email,
        actorType: decoded.actorType,
        role: decoded.role,
        sid: decoded.sid,
      };
    } catch (error) {
      if (error instanceof UnauthorizedDomainException) {
        throw error;
      }
      throw new UnauthorizedDomainException('Invalid or expired access token.');
    }
  }

  public async verifyRefreshToken(token: string): Promise<RefreshTokenClaims> {
    try {
      const decoded = jwt.verify(
        token,
        this.config.jwtRefreshSecret,
      ) as JwtRawPayload;

      if (
        !decoded.sub ||
        !decoded.sid ||
        (decoded.actorType !== 'USER' && decoded.actorType !== 'ADMIN') ||
        decoded.tokenKind !== 'refresh'
      ) {
        throw new UnauthorizedDomainException('Invalid refresh token payload.');
      }

      return {
        sub: decoded.sub,
        actorType: decoded.actorType,
        sid: decoded.sid,
      };
    } catch (error) {
      if (error instanceof UnauthorizedDomainException) {
        throw error;
      }
      throw new UnauthorizedDomainException('Invalid or expired refresh token.');
    }
  }
}
