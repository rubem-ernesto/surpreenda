import { ClockPort } from '../../../../shared/application/ports/clock.port';
import { IdGeneratorPort } from '../../../../shared/application/ports/id-generator.port';
import { AuthSession, SessionActorType } from '../../domain/entities/auth-session.entity';
import { AdminRole } from '../../domain/entities/admin.entity';
import { PublicTokensOutput } from '../mappers/identity-output.mapper';
import { AuthSessionRepositoryPort } from '../ports/auth-session-repository.port';
import { CryptoTokenPort } from '../ports/crypto-token.port';
import { TokenServicePort } from '../ports/token-service.port';

export async function createSessionAndIssueTokens(params: {
  subjectId: string;
  email: string;
  actorType: SessionActorType;
  role?: AdminRole;
  sessionRepository: AuthSessionRepositoryPort;
  tokenService: TokenServicePort;
  cryptoToken: CryptoTokenPort;
  idGenerator: IdGeneratorPort;
  clock: ClockPort;
}): Promise<PublicTokensOutput> {
  const sessionId = params.idGenerator.generate();
  const now = params.clock.now();

  const pair = await params.tokenService.issueTokenPair({
    sub: params.subjectId,
    email: params.email,
    actorType: params.actorType,
    role: params.role,
    sid: sessionId,
  });

  const session = AuthSession.createNew({
    id: sessionId,
    subjectId: params.subjectId,
    actorType: params.actorType,
    refreshTokenHash: params.cryptoToken.hash(pair.refreshToken),
    expiresAt: pair.refreshExpiresAt,
    now,
  });

  await params.sessionRepository.save(session);

  return {
    accessToken: pair.accessToken,
    refreshToken: pair.refreshToken,
  };
}
