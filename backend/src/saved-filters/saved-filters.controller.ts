import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SavedFiltersService } from './saved-filters.service';
import { CreateSavedFilterDto } from './dto/create-saved-filter.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Saved Filters')
@ApiBearerAuth()
@Controller('saved-filters')
export class SavedFiltersController {
  constructor(private readonly service: SavedFiltersService) {}

  @Get()
  @ApiOperation({ summary: 'List the current user\'s saved filters' })
  findAll(@CurrentUser() user: AuthUser) {
    return this.service.findAllForUser(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Save a new filter for the current user' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateSavedFilterDto) {
    return this.service.create(user.id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a saved filter' })
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.service.remove(id, user.id);
  }
}
