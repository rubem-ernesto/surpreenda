import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  toUserSummary,
  UserSummaryOutput,
} from '../mappers/identity-output.mapper';
import {
  USER_REPOSITORY_PORT,
  UserRepositoryPort,
} from '../ports/user-repository.port';

export interface UpdateUserProfileInput {
  userId: string;
  fullName?: string;
  phone?: string | null;
}

@Injectable()
export class UpdateUserProfileUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: UpdateUserProfileInput): Promise<UserSummaryOutput> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new EntityNotFoundDomainException('User', input.userId);
    }

    user.updateProfile({
      fullName: input.fullName,
      phone: input.phone,
      now: this.clock.now(),
    });

    await this.userRepository.save(user);
    return toUserSummary(user);
  }
}
