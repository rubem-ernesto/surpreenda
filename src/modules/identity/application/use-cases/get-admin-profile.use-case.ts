import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ADMIN_REPOSITORY_PORT,
  AdminRepositoryPort,
} from '../ports/admin-repository.port';
import { AdminSummaryOutput } from './create-admin.use-case';

@Injectable()
export class GetAdminProfileUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY_PORT)
    private readonly adminRepository: AdminRepositoryPort,
  ) {}

  public async execute(adminId: string): Promise<AdminSummaryOutput> {
    const admin = await this.adminRepository.findById(adminId);
    if (!admin) {
      throw new EntityNotFoundDomainException('Admin', adminId);
    }

    return {
      id: admin.id,
      email: admin.email.value,
      fullName: admin.fullName,
      role: admin.role,
      status: admin.status,
      createdAt: admin.createdAt,
    };
  }
}
