export type SessionActorType = 'USER' | 'ADMIN';

export interface AuthSessionProps {
  id: string;
  subjectId: string;
  actorType: SessionActorType;
  refreshTokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class AuthSession {
  private constructor(private readonly props: AuthSessionProps) {}

  public static createNew(params: {
    id: string;
    subjectId: string;
    actorType: SessionActorType;
    refreshTokenHash: string;
    expiresAt: Date;
    now: Date;
  }): AuthSession {
    return new AuthSession({
      id: params.id,
      subjectId: params.subjectId,
      actorType: params.actorType,
      refreshTokenHash: params.refreshTokenHash,
      expiresAt: params.expiresAt,
      revokedAt: null,
      createdAt: params.now,
      updatedAt: params.now,
    });
  }

  public static rehydrate(props: AuthSessionProps): AuthSession {
    return new AuthSession(props);
  }

  public isUsableAt(now: Date): boolean {
    return this.props.revokedAt === null && this.props.expiresAt > now;
  }

  public rotate(refreshTokenHash: string, expiresAt: Date, now: Date): void {
    this.props.refreshTokenHash = refreshTokenHash;
    this.props.expiresAt = expiresAt;
    this.props.updatedAt = now;
  }

  public revoke(now: Date): void {
    if (this.props.revokedAt === null) {
      this.props.revokedAt = now;
      this.props.updatedAt = now;
    }
  }

  public get id(): string {
    return this.props.id;
  }

  public get subjectId(): string {
    return this.props.subjectId;
  }

  public get actorType(): SessionActorType {
    return this.props.actorType;
  }

  public get refreshTokenHash(): string {
    return this.props.refreshTokenHash;
  }

  public get expiresAt(): Date {
    return this.props.expiresAt;
  }

  public get revokedAt(): Date | null {
    return this.props.revokedAt;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
