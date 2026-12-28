import {
  AuthSession,
  SessionActorType,
} from '../../domain/entities/auth-session.entity';

export const AUTH_SESSION_REPOSITORY_PORT = Symbol('AUTH_SESSION_REPOSITORY_PORT');

export interface AuthSessionRepositoryPort {
  save(session: AuthSession): Promise<void>;
  findById(id: string): Promise<AuthSession | null>;
  revokeAllForSubject(
    subjectId: string,
    actorType: SessionActorType,
    revokedAt: Date,
  ): Promise<void>;
}
