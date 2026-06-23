import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { PERMISSIONS, PERMISSION_CATALOG } from '../auth/permissions';

@ApiTags('Permissions')
@ApiBearerAuth()
@Controller('permissions')
export class PermissionsController {
  @Get()
  @RequirePermissions(PERMISSIONS.ROLE_READ)
  @ApiOperation({ summary: 'Permission catalogue grouped by resource' })
  findAll() {
    // Group the flat catalogue by resource for easy rendering.
    const groups: Record<string, { key: string; description: string }[]> = {};
    for (const perm of PERMISSION_CATALOG) {
      (groups[perm.group] ??= []).push({
        key: perm.key,
        description: perm.description,
      });
    }
    return {
      groups: Object.entries(groups).map(([group, permissions]) => ({
        group,
        permissions,
      })),
    };
  }
}
