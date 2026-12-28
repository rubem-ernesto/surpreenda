import { Inject, Injectable } from '@nestjs/common';
import {
  normalizePagination,
  PaginatedResult,
} from '../../../../shared/application/pagination/pagination';
import {
  ADMIN_REPOSITORY_PORT,
  AdminRepositoryPort,
} from '../ports/admin-repository.port';
import { AdminSummaryOutput } from './create-admin.use-case';

@Injectable()
export class ListAdminsUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY_PORT)
    private readonly adminRepository: AdminRepositoryPort,
  ) {}

  public async execute(
    page?: number,
    limit?: number,
  ): Promise<PaginatedResult<AdminSummaryOutput>> {
    const pagination = normalizePagination(page, limit);
    const result = await this.adminRepository.findMany(pagination);

    return {
      ...result,
      items: result.items.map((admin) => ({
        id: admin.id,
        email: admin.email.value,
        fullName: admin.fullName,
        role: admin.role,
        status: admin.status,
        createdAt: admin.createdAt,
      })),
    };
  }
}
