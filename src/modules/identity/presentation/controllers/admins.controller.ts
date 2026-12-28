import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  RateLimit,
  RateLimitGuard,
} from '../../../../shared/infrastructure/rate-limit/rate-limit.guard';
import { PaginationQueryDto } from '../../../../shared/presentation/dto/pagination-query.dto';
import { AccessTokenClaims } from '../../application/ports/token-service.port';
import { CreateAdminUseCase } from '../../application/use-cases/create-admin.use-case';
import { GetAdminProfileUseCase } from '../../application/use-cases/get-admin-profile.use-case';
import { GetAdminSetupStatusUseCase } from '../../application/use-cases/get-admin-setup-status.use-case';
import { ListAdminsUseCase } from '../../application/use-cases/list-admins.use-case';
import { LoginAdminUseCase } from '../../application/use-cases/login-admin.use-case';
import { LogoutUseCase } from '../../application/use-cases/logout.use-case';
import { RefreshSessionUseCase } from '../../application/use-cases/refresh-session.use-case';
import { SetupInitialAdminUseCase } from '../../application/use-cases/setup-initial-admin.use-case';
import { UpdateAdminUseCase } from '../../application/use-cases/update-admin.use-case';
import { AdminRole } from '../../domain/entities/admin.entity';
import {
  ActorTypes,
  AdminRoles,
  CurrentActor,
} from '../../infrastructure/decorators/auth.decorators';
import { ActorGuard } from '../../infrastructure/guards/actor.guard';
import { AuthGuard } from '../../infrastructure/guards/auth.guard';
import {
  CreateAdminDto,
  LoginAdminDto,
  SetupInitialAdminDto,
  UpdateAdminDto,
} from '../dto/admin.dto';
import { LogoutDto, RefreshTokenDto } from '../dto/user-auth.dto';

@ApiTags('Administração · Contas')
@Controller('admins')
export class AdminsController {
  constructor(
    private readonly getAdminSetupStatusUseCase: GetAdminSetupStatusUseCase,
    private readonly setupInitialAdminUseCase: SetupInitialAdminUseCase,
    private readonly loginAdminUseCase: LoginAdminUseCase,
    private readonly refreshSessionUseCase: RefreshSessionUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly createAdminUseCase: CreateAdminUseCase,
    private readonly updateAdminUseCase: UpdateAdminUseCase,
    private readonly getAdminProfileUseCase: GetAdminProfileUseCase,
    private readonly listAdminsUseCase: ListAdminsUseCase,
  ) {}

  @Get('setup-status')
  @ApiOperation({
    summary: 'Check whether the one-time initial administrator setup is still required',
  })
  public getSetupStatus() {
    return this.getAdminSetupStatusUseCase.execute();
  }

  @Post('setup')
  @UseGuards(RateLimitGuard)
  @RateLimit(5, 60)
  @ApiOperation({
    summary:
      'One-time setup to create the very first SUPER_ADMIN from the admin login screen (permanently disabled once an admin exists)',
  })
  public setupInitialAdmin(@Body() dto: SetupInitialAdminDto) {
    return this.setupInitialAdminUseCase.execute({
      email: dto.email,
      password: dto.password,
      fullName: dto.fullName,
    });
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RateLimitGuard)
  @RateLimit(10, 60)
  @ApiOperation({ summary: 'Authenticate an administrator account' })
  public login(@Body() dto: LoginAdminDto) {
    return this.loginAdminUseCase.execute({
      email: dto.email,
      password: dto.password,
    });
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RateLimitGuard)
  @RateLimit(20, 60)
  @ApiOperation({ summary: 'Rotate refresh token and issue a new admin token pair' })
  public refresh(@Body() dto: RefreshTokenDto) {
    return this.refreshSessionUseCase.execute({
      refreshToken: dto.refreshToken,
      expectedActorType: 'ADMIN',
    });
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke current administrator session (or all sessions)' })
  public logout(
    @CurrentActor() actor: AccessTokenClaims,
    @Body() dto: LogoutDto,
  ) {
    return this.logoutUseCase.execute({
      subjectId: actor.sub,
      actorType: 'ADMIN',
      sessionId: actor.sid,
      allSessions: dto?.allSessions,
    });
  }

  @Post()
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('ADMIN')
  @AdminRoles(AdminRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new administrator account (SUPER_ADMIN only)' })
  public create(@Body() dto: CreateAdminDto) {
    return this.createAdminUseCase.execute({
      email: dto.email,
      password: dto.password,
      fullName: dto.fullName,
      role: dto.role,
    });
  }

  @Get('me')
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated administrator profile' })
  public getMe(@CurrentActor() actor: AccessTokenClaims) {
    return this.getAdminProfileUseCase.execute(actor.sub);
  }

  @Get()
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List administrator accounts (Admin only)' })
  public list(@Query() query: PaginationQueryDto) {
    return this.listAdminsUseCase.execute(query.page, query.limit);
  }

  @Patch(':id')
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('ADMIN')
  @AdminRoles(AdminRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update administrator role or status (SUPER_ADMIN only)' })
  public updateAdmin(
    @CurrentActor() actor: AccessTokenClaims,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateAdminDto,
  ) {
    return this.updateAdminUseCase.execute({
      actorAdminId: actor.sub,
      targetAdminId: id,
      role: dto.role,
      status: dto.status,
    });
  }
}
