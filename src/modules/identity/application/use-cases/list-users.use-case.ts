import { Inject, Injectable } from '@nestjs/common';
import {
  normalizePagination,
  PaginatedResult,
} from '../../../../shared/application/pagination/pagination';
import {
  USER_REPOSITORY_PORT,
  UserRepositoryPort,
} from '../ports/user-repository.port';
import { UserSummaryOutput } from './register-user.use-case';

@Injectable()
export class ListUsersUseCase {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: UserRepositoryPort,
  ) {}

  public async execute(
    page?: number,
    limit?: number,
  ): Promise<PaginatedResult<UserSummaryOutput>> {
    const pagination = normalizePagination(page, limit);
    const result = await this.userRepository.findMany(pagination);

    return {
      ...result,
      items: result.items.map((user) => ({
        id: user.id,
        email: user.email.value,
        fullName: user.fullName,
        phone: user.phone,
        status: user.status,
        emailVerifiedAt: user.emailVerifiedAt,
        phoneVerifiedAt: user.phoneVerifiedAt,
        createdAt: user.createdAt,
      })),
    };
  }
}
