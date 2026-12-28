import {
  UnauthorizedDomainException,
  ValidationDomainException,
} from '../../src/shared/domain/exceptions/domain.exception';
import { ClockPort } from '../../src/shared/application/ports/clock.port';
import { TransactionManagerPort } from '../../src/shared/application/ports/transaction-manager.port';
import { AdminRepositoryPort } from '../../src/modules/identity/application/ports/admin-repository.port';
import { AuthSessionRepositoryPort } from '../../src/modules/identity/application/ports/auth-session-repository.port';
import { PasswordHasherPort } from '../../src/modules/identity/application/ports/password-hasher.port';
import { UserRepositoryPort } from '../../src/modules/identity/application/ports/user-repository.port';
import { ChangeUserPasswordUseCase } from '../../src/modules/identity/application/use-cases/change-user-password.use-case';
import { UpdateAdminUseCase } from '../../src/modules/identity/application/use-cases/update-admin.use-case';
import { UpdateUserStatusUseCase } from '../../src/modules/identity/application/use-cases/update-user-status.use-case';
import {
  Admin,
  AdminRole,
  AdminStatus,
} from '../../src/modules/identity/domain/entities/admin.entity';
import { User, UserStatus } from '../../src/modules/identity/domain/entities/user.entity';

describe('Identity Management (Password & Status)', () => {
  const now = new Date('2026-12-04T12:00:00.000Z');

  function makeSut() {
    const user = User.createNew({
      id: 'user-1',
      email: 'maria@example.com',
      fullName: 'Maria Silva',
      passwordHash: 'hash:OldPass123!',
      now,
    });

    const superAdmin = Admin.createNew({
      id: 'admin-1',
      email: 'super@surpreenda.ao',
      fullName: 'Super Admin',
      passwordHash: 'hash:AdminPass123!',
      role: AdminRole.SUPER_ADMIN,
      now,
    });

    const operator = Admin.createNew({
      id: 'admin-2',
      email: 'operator@surpreenda.ao',
      fullName: 'Operator',
      passwordHash: 'hash:AdminPass123!',
      role: AdminRole.OPERATOR,
      now,
    });

    const admins = new Map<string, Admin>([
      [superAdmin.id, superAdmin],
      [operator.id, operator],
    ]);

    const userRepo: UserRepositoryPort = {
      save: jest.fn(async () => undefined),
      findById: jest.fn(async (id) => (id === user.id ? user : null)),
      findByEmail: jest.fn(),
      findMany: jest.fn(),
    };

    const adminRepo: AdminRepositoryPort = {
      save: jest.fn(async () => undefined),
      count: jest.fn(async () => admins.size),
      countActiveSuperAdmins: jest.fn(
        async () =>
          [...admins.values()].filter(
            (a) => a.isActive() && a.isSuperAdmin(),
          ).length,
      ),
      createInitialSuperAdminIfEmpty: jest.fn(),
      findById: jest.fn(async (id) => admins.get(id) ?? null),
      findByEmail: jest.fn(),
      findMany: jest.fn(),
    };

    const sessionRepo: AuthSessionRepositoryPort = {
      save: jest.fn(),
      findById: jest.fn(),
      revokeAllForSubject: jest.fn(async () => undefined),
    };

    const passwordHasher: PasswordHasherPort = {
      hash: jest.fn(async (raw) => `hash:${raw}`),
      compare: jest.fn(async (raw, hash) => `hash:${raw}` === hash),
    };

    const txManager: TransactionManagerPort = {
      run: jest.fn(async (work) => work()),
    };

    const clock: ClockPort = { now: jest.fn(() => now) };

    return {
      sessionRepo,
      changePasswordUseCase: new ChangeUserPasswordUseCase(
        userRepo,
        sessionRepo,
        passwordHasher,
        txManager,
        clock,
      ),
      updateUserStatusUseCase: new UpdateUserStatusUseCase(
        userRepo,
        sessionRepo,
        txManager,
        clock,
      ),
      updateAdminUseCase: new UpdateAdminUseCase(
        adminRepo,
        sessionRepo,
        txManager,
        clock,
      ),
    };
  }

  it('verifies current password and revokes sessions on password change', async () => {
    const { changePasswordUseCase, sessionRepo } = makeSut();

    await expect(
      changePasswordUseCase.execute({
        userId: 'user-1',
        currentPassword: 'WrongPassword',
        newPassword: 'NewStrongPass123!',
      }),
    ).rejects.toThrow(UnauthorizedDomainException);

    const res = await changePasswordUseCase.execute({
      userId: 'user-1',
      currentPassword: 'OldPass123!',
      newPassword: 'NewStrongPass123!',
    });

    expect(res).toEqual({ changed: true });
    expect(sessionRepo.revokeAllForSubject).toHaveBeenCalledWith(
      'user-1',
      'USER',
      now,
    );
  });

  it('suspends customer user and revokes sessions', async () => {
    const { updateUserStatusUseCase, sessionRepo } = makeSut();

    const suspended = await updateUserStatusUseCase.execute({
      userId: 'user-1',
      status: UserStatus.SUSPENDED,
    });

    expect(suspended.status).toBe(UserStatus.SUSPENDED);
    expect(sessionRepo.revokeAllForSubject).toHaveBeenCalledWith(
      'user-1',
      'USER',
      now,
    );
  });

  it('protects self-suspension/demotion and promotes/suspends operator admins', async () => {
    const { updateAdminUseCase, sessionRepo } = makeSut();

    await expect(
      updateAdminUseCase.execute({
        actorAdminId: 'admin-1',
        targetAdminId: 'admin-1',
        status: AdminStatus.SUSPENDED,
      }),
    ).rejects.toThrow(ValidationDomainException);

    await expect(
      updateAdminUseCase.execute({
        actorAdminId: 'admin-1',
        targetAdminId: 'admin-1',
        role: AdminRole.OPERATOR,
      }),
    ).rejects.toThrow(ValidationDomainException);

    const suspendedOp = await updateAdminUseCase.execute({
      actorAdminId: 'admin-1',
      targetAdminId: 'admin-2',
      status: AdminStatus.SUSPENDED,
    });

    expect(suspendedOp.status).toBe(AdminStatus.SUSPENDED);
    expect(sessionRepo.revokeAllForSubject).toHaveBeenCalledWith(
      'admin-2',
      'ADMIN',
      now,
    );
  });
});
