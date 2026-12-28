import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ForbiddenDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  AccessTokenClaims,
  ActorType,
} from '../../application/ports/token-service.port';
import { AdminRole } from '../../domain/entities/admin.entity';
import {
  ACTOR_TYPES_KEY,
  ADMIN_ROLES_KEY,
} from '../decorators/auth.decorators';

@Injectable()
export class ActorGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  public canActivate(context: ExecutionContext): boolean {
    const allowedActorTypes = this.reflector.getAllAndOverride<ActorType[]>(
      ACTOR_TYPES_KEY,
      [context.getHandler(), context.getClass()],
    );

    const allowedAdminRoles = this.reflector.getAllAndOverride<AdminRole[]>(
      ADMIN_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!allowedActorTypes?.length && !allowedAdminRoles?.length) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ actor?: AccessTokenClaims }>();
    const actor = request.actor;

    if (!actor) {
      throw new ForbiddenDomainException();
    }

    if (allowedActorTypes?.length && !allowedActorTypes.includes(actor.actorType)) {
      throw new ForbiddenDomainException(
        'Your account type is not permitted to access this resource.',
      );
    }

    if (allowedAdminRoles?.length) {
      if (actor.actorType !== 'ADMIN' || !actor.role || !allowedAdminRoles.includes(actor.role)) {
        throw new ForbiddenDomainException(
          'Insufficient administrative permissions.',
        );
      }
    }

    return true;
  }
}
