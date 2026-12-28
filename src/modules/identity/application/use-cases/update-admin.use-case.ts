import { Inject, Injectable } from '@nestjs/common';
import {
  EntityNotFoundDomainException,
  ValidationDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  TRANSACTION_MANAGER_PORT,
  TransactionManagerPort,
} from '../../../../shared/application/ports/transaction-manager.port';
import { AdminRole, AdminStatus } from '../../domain/entities/admin.entity';
import {
  AdminSummaryOutput,
  toAdminSummary,
} from '../mappers/identity-output.mapper';
import {
  ADMIN_REPOSITORY_PORT,
  AdminRepositoryPort,
} from '../ports/admin-repository.port';
import {
  AUTH_SESSION_REPOSITORY_PORT,
  AuthSessionRepositoryPort,
} from '../ports/auth-session-repository.port';

@Injectable()
export class UpdateAdminUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY_PORT)
    private readonly adminRepository: AdminRepositoryPort,
    @Inject(AUTH_SESSION_REPOSITORY_PORT)
    private readonly sessionRepository: AuthSessionRepositoryPort,
    @Inject(TRANSACTION_MANAGER_PORT)
    private readonly transactionManager: TransactionManagerPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(params: {
    actorAdminId: string;
    targetAdminId: string;
    role?: AdminRole;
    status?: AdminStatus;
  }): Promise<AdminSummaryOutput> {
    const now = this.clock.now();

    const updated = await this.transactionManager.run(async () => {
      const target = await this.adminRepository.findById(params.targetAdminId);
      if (!target) {
        throw new EntityNotFoundDomainException('Admin', params.targetAdminId);
      }

      if (params.actorAdminId === target.id) {
        if (params.status === AdminStatus.SUSPENDED) {
          throw new ValidationDomainException(
            'Administrators cannot suspend their own account.',
            'CANNOT_SUSPEND_SELF',
          );
        }
        if (
          params.role !== undefined &&
          params.role !== target.role &&
          target.isSuperAdmin()
        ) {
          throw new ValidationDomainException(
            'Super administrators cannot demote their own role.',
            'CANNOT_DEMOTE_SELF',
          );
        }
      }

      const wasActiveSuperAdmin =
        target.isActive() && target.isSuperAdmin();
      const nextRole = params.role ?? target.role;
      const nextStatus = params.status ?? target.status;
      const remainsActiveSuperAdmin =
        nextStatus === AdminStatus.ACTIVE && nextRole === AdminRole.SUPER_ADMIN;

      if (wasActiveSuperAdmin && !remainsActiveSuperAdmin) {
        const activeSuperAdminCount =
          await this.adminRepository.countActiveSuperAdmins();
        if (activeSuperAdminCount <= 1) {
          throw new ValidationDomainException(
            'At least one active SUPER_ADMIN account must remain.',
            'LAST_SUPER_ADMIN_PROTECTED',
          );
        }
      }

      target.updateAccess({
        role: params.role,
        status: params.status,
        now,
      });

      await this.adminRepository.save(target);

      if (target.status === AdminStatus.SUSPENDED) {
        await this.sessionRepository.revokeAllForSubject(target.id, 'ADMIN', now);
      }

      return target;
    });

    return toAdminSummary(updated);
  }
}
