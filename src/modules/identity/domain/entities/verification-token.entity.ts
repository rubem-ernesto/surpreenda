export enum VerificationPurpose {
  PASSWORD_RESET = 'PASSWORD_RESET',
  EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
  PHONE_VERIFICATION = 'PHONE_VERIFICATION',
}

export interface VerificationTokenProps {
  id: string;
  userId: string;
  purpose: VerificationPurpose;
  channelTarget: string;
  tokenHash: string;
  expiresAt: Date;
  consumedAt: Date | null;
  createdAt: Date;
}

export class VerificationToken {
  private constructor(private readonly props: VerificationTokenProps) {}

  public static createNew(params: {
    id: string;
    userId: string;
    purpose: VerificationPurpose;
    channelTarget: string;
    tokenHash: string;
    expiresAt: Date;
    now: Date;
  }): VerificationToken {
    return new VerificationToken({
      id: params.id,
      userId: params.userId,
      purpose: params.purpose,
      channelTarget: params.channelTarget,
      tokenHash: params.tokenHash,
      expiresAt: params.expiresAt,
      consumedAt: null,
      createdAt: params.now,
    });
  }

  public static rehydrate(props: VerificationTokenProps): VerificationToken {
    return new VerificationToken(props);
  }

  public isUsableAt(now: Date): boolean {
    return this.props.consumedAt === null && this.props.expiresAt > now;
  }

  public consume(now: Date): void {
    this.props.consumedAt = now;
  }

  public get id(): string {
    return this.props.id;
  }

  public get userId(): string {
    return this.props.userId;
  }

  public get purpose(): VerificationPurpose {
    return this.props.purpose;
  }

  public get channelTarget(): string {
    return this.props.channelTarget;
  }

  public get tokenHash(): string {
    return this.props.tokenHash;
  }

  public get expiresAt(): Date {
    return this.props.expiresAt;
  }

  public get consumedAt(): Date | null {
    return this.props.consumedAt;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }
}
