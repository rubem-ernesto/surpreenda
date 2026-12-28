import {
  VerificationPurpose,
  VerificationToken,
} from '../../domain/entities/verification-token.entity';

export const VERIFICATION_TOKEN_REPOSITORY_PORT = Symbol(
  'VERIFICATION_TOKEN_REPOSITORY_PORT',
);

export interface VerificationTokenRepositoryPort {
  save(token: VerificationToken): Promise<void>;
  findLatestActive(
    userId: string,
    purpose: VerificationPurpose,
  ): Promise<VerificationToken | null>;
  invalidateAllActive(
    userId: string,
    purpose: VerificationPurpose,
    now: Date,
  ): Promise<void>;
}
