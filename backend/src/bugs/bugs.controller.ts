import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { BugsService } from './bugs.service';
import { CreateBugDto } from './dto/create-bug.dto';
import { UpdateBugDto } from './dto/update-bug.dto';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { PERMISSIONS } from '../auth/permissions';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';

@ApiTags('Bugs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('bugs')
export class BugsController {
  constructor(private readonly bugsService: BugsService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.PROJECT_UPDATE)
  @ApiOperation({ summary: 'Create a new bug in a project' })
  @ApiCreatedResponse({ description: 'Bug logged successfully' })
  create(@Body() dto: CreateBugDto) {
    return this.bugsService.create(dto);
  }

  @Get('search')
  @ApiOperation({ summary: 'Cross-project bug search with optional filters' })
  @ApiOkResponse({ description: 'Matching bugs' })
  search(
    @Query('q') q?: string,
    @Query('status') status?: string,
    @Query('severity') severity?: string,
    @Query('assigneeId') assigneeId?: string,
    @Query('projectId') projectId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.bugsService.search({
      q,
      status,
      severity,
      assigneeId,
      projectId,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get()
  @ApiOperation({ summary: 'List all bugs for a specific project' })
  @ApiOkResponse({ description: 'List of bugs' })
  findAll(@Query('projectId') projectId: string) {
    return this.bugsService.findAll(projectId);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PROJECT_UPDATE)
  @ApiOperation({ summary: 'Update a bug' })
  @ApiOkResponse({ description: 'Bug updated successfully' })
  update(@Param('id') id: string, @Body() dto: UpdateBugDto) {
    return this.bugsService.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PROJECT_UPDATE)
  @ApiOperation({ summary: 'Delete a bug' })
  @ApiOkResponse({ description: 'Bug deleted successfully' })
  remove(@Param('id') id: string) {
    return this.bugsService.remove(id);
  }
}
