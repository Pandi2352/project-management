import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';
import { PERMISSIONS } from '../permissions';
import type { AuthUser } from '../decorators/current-user.decorator';

/**
 * Global guard that runs after JwtAuthGuard. Routes without
 * @RequirePermissions() pass through untouched. A user with the `*` wildcard
 * permission (Super Admin) always passes.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required || required.length === 0) return true;

    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthUser }>();
    const perms = request.user?.permissions ?? [];

    if (perms.includes(PERMISSIONS.ALL)) return true;

    const ok = required.every((p) => perms.includes(p));
    if (!ok) {
      throw new ForbiddenException('You do not have the required permission');
    }
    return true;
  }
}
