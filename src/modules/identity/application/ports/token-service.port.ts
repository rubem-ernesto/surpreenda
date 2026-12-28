import { AdminRole } from '../../domain/entities/admin.entity';

export const TOKEN_SERVICE_PORT = Symbol('TOKEN_SERVICE_PORT');

export type ActorType = 'USER' | 'ADMIN';

export interface AccessTokenClaims {
  sub: string;
  email: string;
  actorType: ActorType;
  role?: AdminRole;
  sid: string;
}

export interface RefreshTokenClaims {
  sub: string;
  actorType: ActorType;
  sid: string;
}

export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export interface TokenServicePort {
  issueTokenPair(claims: AccessTokenClaims): Promise<AuthTokenPair>;
  verifyAccessToken(token: string): Promise<AccessTokenClaims>;
  verifyRefreshToken(token: string): Promise<RefreshTokenClaims>;
}
