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
import { ChangeUserPasswordUseCase } from '../../application/use-cases/change-user-password.use-case';
import { ConfirmContactVerificationUseCase } from '../../application/use-cases/confirm-contact-verification.use-case';
import { ConfirmPasswordResetUseCase } from '../../application/use-cases/confirm-password-reset.use-case';
import { GetUserProfileUseCase } from '../../application/use-cases/get-user-profile.use-case';
import { ListUsersUseCase } from '../../application/use-cases/list-users.use-case';
import { LoginUserUseCase } from '../../application/use-cases/login-user.use-case';
import { LogoutUseCase } from '../../application/use-cases/logout.use-case';
import { RefreshSessionUseCase } from '../../application/use-cases/refresh-session.use-case';
import { RegisterUserUseCase } from '../../application/use-cases/register-user.use-case';
import { RequestContactVerificationUseCase } from '../../application/use-cases/request-contact-verification.use-case';
import { RequestPasswordResetUseCase } from '../../application/use-cases/request-password-reset.use-case';
import { UpdateUserProfileUseCase } from '../../application/use-cases/update-user-profile.use-case';
import { UpdateUserStatusUseCase } from '../../application/use-cases/update-user-status.use-case';
import { ActorTypes, CurrentActor } from '../../infrastructure/decorators/auth.decorators';
import { ActorGuard } from '../../infrastructure/guards/actor.guard';
import { AuthGuard } from '../../infrastructure/guards/auth.guard';
import {
  ChangeUserPasswordDto,
  ConfirmContactVerificationDto,
  ConfirmPasswordResetDto,
  LoginUserDto,
  LogoutDto,
  RefreshTokenDto,
  RegisterUserDto,
  RequestContactVerificationDto,
  RequestPasswordResetDto,
  UpdateUserProfileDto,
  UpdateUserStatusDto,
} from '../dto/user-auth.dto';

@ApiTags('Clientes')
@Controller('users')
export class UsersController {
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly loginUserUseCase: LoginUserUseCase,
    private readonly refreshSessionUseCase: RefreshSessionUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly getUserProfileUseCase: GetUserProfileUseCase,
    private readonly updateUserProfileUseCase: UpdateUserProfileUseCase,
    private readonly requestPasswordResetUseCase: RequestPasswordResetUseCase,
    private readonly confirmPasswordResetUseCase: ConfirmPasswordResetUseCase,
    private readonly requestContactVerificationUseCase: RequestContactVerificationUseCase,
    private readonly confirmContactVerificationUseCase: ConfirmContactVerificationUseCase,
    private readonly changeUserPasswordUseCase: ChangeUserPasswordUseCase,
    private readonly updateUserStatusUseCase: UpdateUserStatusUseCase,
    private readonly listUsersUseCase: ListUsersUseCase,
  ) {}

  @Post('register')
  @UseGuards(RateLimitGuard)
  @RateLimit(10, 60)
  @ApiOperation({ summary: 'Register a new customer user account' })
  public register(@Body() dto: RegisterUserDto) {
    return this.registerUserUseCase.execute({
      email: dto.email,
      password: dto.password,
      fullName: dto.fullName,
      phone: dto.phone,
    });
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RateLimitGuard)
  @RateLimit(10, 60)
  @ApiOperation({ summary: 'Authenticate a customer user account' })
  public login(@Body() dto: LoginUserDto) {
    return this.loginUserUseCase.execute({
      email: dto.email,
      password: dto.password,
    });
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RateLimitGuard)
  @RateLimit(20, 60)
  @ApiOperation({ summary: 'Rotate refresh token and issue a new customer token pair' })
  public refresh(@Body() dto: RefreshTokenDto) {
    return this.refreshSessionUseCase.execute({
      refreshToken: dto.refreshToken,
      expectedActorType: 'USER',
    });
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('USER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke current customer session (or all sessions)' })
  public logout(
    @CurrentActor() actor: AccessTokenClaims,
    @Body() dto: LogoutDto,
  ) {
    return this.logoutUseCase.execute({
      subjectId: actor.sub,
      actorType: 'USER',
      sessionId: actor.sid,
      allSessions: dto?.allSessions,
    });
  }

  @Post('password-reset/request')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RateLimitGuard)
  @RateLimit(5, 60)
  @ApiOperation({ summary: 'Request a customer password reset token' })
  public requestPasswordReset(@Body() dto: RequestPasswordResetDto) {
    return this.requestPasswordResetUseCase.execute(dto.email);
  }

  @Post('password-reset/confirm')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RateLimitGuard)
  @RateLimit(5, 60)
  @ApiOperation({ summary: 'Confirm customer password reset with token' })
  public confirmPasswordReset(@Body() dto: ConfirmPasswordResetDto) {
    return this.confirmPasswordResetUseCase.execute({
      email: dto.email,
      token: dto.token,
      newPassword: dto.newPassword,
    });
  }

  @Post('verification/request')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard, ActorGuard, RateLimitGuard)
  @ActorTypes('USER')
  @RateLimit(5, 60)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Request contact channel verification (email or phone)' })
  public requestVerification(
    @CurrentActor() actor: AccessTokenClaims,
    @Body() dto: RequestContactVerificationDto,
  ) {
    return this.requestContactVerificationUseCase.execute({
      userId: actor.sub,
      channel: dto.channel,
    });
  }

  @Post('verification/confirm')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard, ActorGuard, RateLimitGuard)
  @ActorTypes('USER')
  @RateLimit(10, 60)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Confirm contact channel ownership using verification token' })
  public confirmVerification(
    @CurrentActor() actor: AccessTokenClaims,
    @Body() dto: ConfirmContactVerificationDto,
  ) {
    return this.confirmContactVerificationUseCase.execute({
      userId: actor.sub,
      channel: dto.channel,
      token: dto.token,
    });
  }

  @Get('me')
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('USER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated customer user profile' })
  public getMe(@CurrentActor() actor: AccessTokenClaims) {
    return this.getUserProfileUseCase.execute(actor.sub);
  }

  @Patch('me')
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('USER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update authenticated customer profile' })
  public updateMe(
    @CurrentActor() actor: AccessTokenClaims,
    @Body() dto: UpdateUserProfileDto,
  ) {
    return this.updateUserProfileUseCase.execute({
      userId: actor.sub,
      fullName: dto.fullName,
      phone: dto.phone,
    });
  }

  @Post('me/change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('USER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change authenticated customer password and revoke sessions' })
  public changePassword(
    @CurrentActor() actor: AccessTokenClaims,
    @Body() dto: ChangeUserPasswordDto,
  ) {
    return this.changeUserPasswordUseCase.execute({
      userId: actor.sub,
      currentPassword: dto.currentPassword,
      newPassword: dto.newPassword,
    });
  }

  @Get()
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List registered customer users (Admin only)' })
  public list(@Query() query: PaginationQueryDto) {
    return this.listUsersUseCase.execute(query.page, query.limit);
  }

  @Patch(':id/status')
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activate or suspend a customer user account (Admin only)' })
  public updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.updateUserStatusUseCase.execute({
      userId: id,
      status: dto.status,
    });
  }
}
