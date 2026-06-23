import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { QueryProjectDto } from './dto/query-project.dto';
import { StatsQueryDto } from './dto/stats-query.dto';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/decorators/current-user.decorator';
import { PERMISSIONS } from '../auth/permissions';

@ApiTags('Projects')
@ApiBearerAuth()
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  /**
   * Returns the user id to scope queries to, or null if the user may read all
   * projects. Throws if the user has no project-read permission at all.
   */
  private scopeFor(user: AuthUser): string | null {
    const perms = user.permissions;
    if (perms.includes('*') || perms.includes(PERMISSIONS.PROJECT_READ_ALL)) {
      return null;
    }
    if (perms.includes(PERMISSIONS.PROJECT_READ_OWN)) {
      return user.id;
    }
    throw new ForbiddenException('You cannot view projects');
  }

  @Post()
  @RequirePermissions(PERMISSIONS.PROJECT_CREATE)
  @ApiOperation({ summary: 'Create a new project' })
  @ApiCreatedResponse({ description: 'Project created successfully' })
  create(@Body() dto: CreateProjectDto) {
    return this.projectsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List projects (paginated, scoped to permissions)' })
  @ApiOkResponse({ description: 'Paginated list of projects' })
  findAll(@Query() query: QueryProjectDto, @CurrentUser() user: AuthUser) {
    return this.projectsService.findAll(query, this.scopeFor(user));
  }

  @Get('stats')
  @ApiOperation({ summary: 'Project counts for dashboard cards' })
  @ApiOkResponse({ description: 'Aggregate counts and total budget' })
  getStats(@Query() _query: StatsQueryDto, @CurrentUser() user: AuthUser) {
    // currentUserId always comes from the token now (ignore any query param).
    return this.projectsService.getStats(user.id, this.scopeFor(user));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single project by id' })
  @ApiOkResponse({ description: 'The project' })
  @ApiNotFoundResponse({ description: 'Project not found' })
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.projectsService.findOne(id, this.scopeFor(user));
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PROJECT_UPDATE)
  @ApiOperation({ summary: 'Update an existing project' })
  @ApiOkResponse({ description: 'Project updated successfully' })
  @ApiNotFoundResponse({ description: 'Project not found' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.projectsService.update(id, dto, this.scopeFor(user));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.PROJECT_DELETE)
  @ApiOperation({ summary: 'Delete a project' })
  @ApiNoContentResponse({ description: 'Project deleted successfully' })
  @ApiNotFoundResponse({ description: 'Project not found' })
  remove(@Param('id') id: string) {
    return this.projectsService.remove(id);
  }
}
