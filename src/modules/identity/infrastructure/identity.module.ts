import { Module } from '@nestjs/common';
import { BcryptPasswordHasherAdapter } from '../adapters/bcrypt-password-hasher.adapter';
import { ConsoleEmailSenderAdapter } from '../adapters/console-email-sender.adapter';
import { JwtTokenAdapter } from '../adapters/jwt-token.adapter';
import { NodeCryptoTokenAdapter } from '../adapters/node-crypto-token.adapter';
import { PrismaAdminRepositoryAdapter } from '../adapters/prisma-admin-repository.adapter';
import { PrismaAuthSessionRepositoryAdapter } from '../adapters/prisma-auth-session-repository.adapter';
import { PrismaUserRepositoryAdapter } from '../adapters/prisma-user-repository.adapter';
import { PrismaVerificationTokenRepositoryAdapter } from '../adapters/prisma-verification-token-repository.adapter';
import { ADMIN_REPOSITORY_PORT } from '../application/ports/admin-repository.port';
import { AUTH_SESSION_REPOSITORY_PORT } from '../application/ports/auth-session-repository.port';
import { CRYPTO_TOKEN_PORT } from '../application/ports/crypto-token.port';
import { EMAIL_SENDER_PORT } from '../application/ports/email-sender.port';
import { PASSWORD_HASHER_PORT } from '../application/ports/password-hasher.port';
import { TOKEN_SERVICE_PORT } from '../application/ports/token-service.port';
import { USER_REPOSITORY_PORT } from '../application/ports/user-repository.port';
import { VERIFICATION_TOKEN_REPOSITORY_PORT } from '../application/ports/verification-token-repository.port';
import { ConfirmContactVerificationUseCase } from '../application/use-cases/confirm-contact-verification.use-case';
import { ConfirmPasswordResetUseCase } from '../application/use-cases/confirm-password-reset.use-case';
import { CreateAdminUseCase } from '../application/use-cases/create-admin.use-case';
import { GetAdminProfileUseCase } from '../application/use-cases/get-admin-profile.use-case';
import { GetAdminSetupStatusUseCase } from '../application/use-cases/get-admin-setup-status.use-case';
import { GetUserProfileUseCase } from '../application/use-cases/get-user-profile.use-case';
import { ListAdminsUseCase } from '../application/use-cases/list-admins.use-case';
import { ListUsersUseCase } from '../application/use-cases/list-users.use-case';
import { LoginAdminUseCase } from '../application/use-cases/login-admin.use-case';
import { LoginUserUseCase } from '../application/use-cases/login-user.use-case';
import { LogoutUseCase } from '../application/use-cases/logout.use-case';
import { RefreshSessionUseCase } from '../application/use-cases/refresh-session.use-case';
import { RegisterUserUseCase } from '../application/use-cases/register-user.use-case';
import { RequestContactVerificationUseCase } from '../application/use-cases/request-contact-verification.use-case';
import { RequestPasswordResetUseCase } from '../application/use-cases/request-password-reset.use-case';
import { SetupInitialAdminUseCase } from '../application/use-cases/setup-initial-admin.use-case';
import { UpdateAdminUseCase } from '../application/use-cases/update-admin.use-case';
import { UpdateUserProfileUseCase } from '../application/use-cases/update-user-profile.use-case';
import { UpdateUserStatusUseCase } from '../application/use-cases/update-user-status.use-case';
import { ChangeUserPasswordUseCase } from '../application/use-cases/change-user-password.use-case';
import { ActorGuard } from './guards/actor.guard';
import { AuthGuard } from './guards/auth.guard';
import { AdminsController } from '../presentation/controllers/admins.controller';
import { UsersController } from '../presentation/controllers/users.controller';

@Module({
  controllers: [UsersController, AdminsController],
  providers: [
    { provide: USER_REPOSITORY_PORT, useClass: PrismaUserRepositoryAdapter },
    { provide: ADMIN_REPOSITORY_PORT, useClass: PrismaAdminRepositoryAdapter },
    {
      provide: AUTH_SESSION_REPOSITORY_PORT,
      useClass: PrismaAuthSessionRepositoryAdapter,
    },
    {
      provide: VERIFICATION_TOKEN_REPOSITORY_PORT,
      useClass: PrismaVerificationTokenRepositoryAdapter,
    },
    { provide: PASSWORD_HASHER_PORT, useClass: BcryptPasswordHasherAdapter },
    { provide: TOKEN_SERVICE_PORT, useClass: JwtTokenAdapter },
    { provide: CRYPTO_TOKEN_PORT, useClass: NodeCryptoTokenAdapter },
    { provide: EMAIL_SENDER_PORT, useClass: ConsoleEmailSenderAdapter },
    RegisterUserUseCase,
    LoginUserUseCase,
    RefreshSessionUseCase,
    LogoutUseCase,
    GetUserProfileUseCase,
    UpdateUserProfileUseCase,
    ChangeUserPasswordUseCase,
    UpdateUserStatusUseCase,
    RequestPasswordResetUseCase,
    ConfirmPasswordResetUseCase,
    RequestContactVerificationUseCase,
    ConfirmContactVerificationUseCase,
    ListUsersUseCase,
    GetAdminSetupStatusUseCase,
    SetupInitialAdminUseCase,
    CreateAdminUseCase,
    UpdateAdminUseCase,
    LoginAdminUseCase,
    GetAdminProfileUseCase,
    ListAdminsUseCase,
    AuthGuard,
    ActorGuard,
  ],
  exports: [
    TOKEN_SERVICE_PORT,
    AUTH_SESSION_REPOSITORY_PORT,
    USER_REPOSITORY_PORT,
    ADMIN_REPOSITORY_PORT,
    PASSWORD_HASHER_PORT,
    AuthGuard,
    ActorGuard,
  ],
})
export class IdentityModule {}
