import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ForbiddenDomainException } from '../../src/shared/domain/exceptions/domain.exception';
import { AccessTokenClaims } from '../../src/modules/identity/application/ports/token-service.port';
import { AdminRole } from '../../src/modules/identity/domain/entities/admin.entity';
import { ActorGuard } from '../../src/modules/identity/infrastructure/guards/actor.guard';

describe('ActorGuard Authorization', () => {
  function createContext(actor?: AccessTokenClaims): ExecutionContext {
    return {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ actor }),
      }),
    } as unknown as ExecutionContext;
  }

  it('blocks a customer USER from accessing an ADMIN-only route', () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(['ADMIN'])
        .mockReturnValueOnce(undefined),
    } as unknown as Reflector;

    const guard = new ActorGuard(reflector);
    const context = createContext({
      sub: 'user-1',
      email: 'user@example.com',
      actorType: 'USER',
      sid: 'sid-1',
    });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenDomainException);
  });

  it('blocks an OPERATOR admin from accessing a SUPER_ADMIN-only route', () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(['ADMIN'])
        .mockReturnValueOnce([AdminRole.SUPER_ADMIN]),
    } as unknown as Reflector;

    const guard = new ActorGuard(reflector);
    const context = createContext({
      sub: 'admin-1',
      email: 'op@surpreenda.ao',
      actorType: 'ADMIN',
      role: AdminRole.OPERATOR,
      sid: 'sid-2',
    });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenDomainException);
  });

  it('allows a SUPER_ADMIN to access a SUPER_ADMIN route', () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(['ADMIN'])
        .mockReturnValueOnce([AdminRole.SUPER_ADMIN]),
    } as unknown as Reflector;

    const guard = new ActorGuard(reflector);
    const context = createContext({
      sub: 'admin-1',
      email: 'super@surpreenda.ao',
      actorType: 'ADMIN',
      role: AdminRole.SUPER_ADMIN,
      sid: 'sid-3',
    });

    expect(guard.canActivate(context)).toBe(true);
  });
});
