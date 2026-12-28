import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import {
  AccessTokenClaims,
  ActorType,
} from '../../application/ports/token-service.port';
import { AdminRole } from '../../domain/entities/admin.entity';

export const ACTOR_TYPES_KEY = 'actor_types';
export const ADMIN_ROLES_KEY = 'admin_roles';

export const ActorTypes = (...types: ActorType[]) =>
  SetMetadata(ACTOR_TYPES_KEY, types);

export const AdminRoles = (...roles: AdminRole[]) =>
  SetMetadata(ADMIN_ROLES_KEY, roles);

export const CurrentActor = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AccessTokenClaims => {
    const request = ctx.switchToHttp().getRequest<{ actor: AccessTokenClaims }>();
    return request.actor;
  },
);
