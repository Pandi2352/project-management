import {
  Body,
  Controller,
  Delete,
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
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { TeamsService } from './teams.service';
import { CreateTeamDto } from './dto/create-team.dto';
import { UpdateTeamDto } from './dto/update-team.dto';
import { QueryTeamDto } from './dto/query-team.dto';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { PERMISSIONS } from '../auth/permissions';

@ApiTags('Teams')
@ApiBearerAuth()
@Controller('teams')
export class TeamsController {
  constructor(private readonly teamsService: TeamsService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.TEAM_CREATE)
  @ApiOperation({ summary: 'Create a new team' })
  @ApiCreatedResponse({ description: 'Team created successfully' })
  create(@Body() dto: CreateTeamDto) {
    return this.teamsService.create(dto);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.TEAM_READ)
  @ApiOperation({ summary: 'List all teams' })
  @ApiOkResponse({ description: 'List of teams' })
  findAll(@Query() query: QueryTeamDto) {
    return this.teamsService.findAll(query);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.TEAM_READ)
  @ApiOperation({ summary: 'Get a single team by id' })
  @ApiOkResponse({ description: 'The team details' })
  @ApiNotFoundResponse({ description: 'Team not found' })
  findOne(@Param('id') id: string) {
    return this.teamsService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.TEAM_UPDATE)
  @ApiOperation({ summary: 'Update an existing team' })
  @ApiOkResponse({ description: 'Team updated successfully' })
  @ApiNotFoundResponse({ description: 'Team not found' })
  update(@Param('id') id: string, @Body() dto: UpdateTeamDto) {
    return this.teamsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.TEAM_DELETE)
  @ApiOperation({ summary: 'Delete a team' })
  @ApiOkResponse({ description: 'Team deleted successfully' })
  @ApiNotFoundResponse({ description: 'Team not found' })
  remove(@Param('id') id: string) {
    return this.teamsService.remove(id);
  }
}
