import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  USER_REPOSITORY_PORT,
  UserRepositoryPort,
} from '../ports/user-repository.port';
import { UserSummaryOutput } from './register-user.use-case';

@Injectable()
export class GetUserProfileUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
  ) {}

  public async execute(userId: string): Promise<UserSummaryOutput> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new EntityNotFoundDomainException('User', userId);
    }

    return {
      id: user.id,
      email: user.email.value,
      fullName: user.fullName,
      phone: user.phone,
      status: user.status,
      emailVerifiedAt: user.emailVerifiedAt,
      phoneVerifiedAt: user.phoneVerifiedAt,
      createdAt: user.createdAt,
    };
  }
}
