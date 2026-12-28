import { Inject, Injectable } from '@nestjs/common';
import {
  ADMIN_REPOSITORY_PORT,
  AdminRepositoryPort,
} from '../ports/admin-repository.port';

@Injectable()
export class GetAdminSetupStatusUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY_PORT)
    private readonly adminRepository: AdminRepositoryPort,
  ) {}

  public async execute(): Promise<{ requiresInitialSetup: boolean }> {
    const count = await this.adminRepository.count();
    return { requiresInitialSetup: count === 0 };
  }
}
