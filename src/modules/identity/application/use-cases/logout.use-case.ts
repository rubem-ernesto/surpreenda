import { Inject, Injectable } from '@nestjs/common';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  AUTH_SESSION_REPOSITORY_PORT,
  AuthSessionRepositoryPort,
} from '../ports/auth-session-repository.port';
import { ActorType } from '../ports/token-service.port';

export interface LogoutInput {
  subjectId: string;
  actorType: ActorType;
  sessionId: string;
  allSessions?: boolean;
}

@Injectable()
export class LogoutUseCase {
  constructor(
    @Inject(AUTH_SESSION_REPOSITORY_PORT)
    private readonly sessionRepository: AuthSessionRepositoryPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: LogoutInput): Promise<{ loggedOut: true }> {
    const now = this.clock.now();

    if (input.allSessions) {
      await this.sessionRepository.revokeAllForSubject(
        input.subjectId,
        input.actorType,
        now,
      );
      return { loggedOut: true };
    }

    const session = await this.sessionRepository.findById(input.sessionId);
    if (
      session &&
      session.subjectId === input.subjectId &&
      session.actorType === input.actorType
    ) {
      session.revoke(now);
      await this.sessionRepository.save(session);
    }

    return { loggedOut: true };
  }
}
