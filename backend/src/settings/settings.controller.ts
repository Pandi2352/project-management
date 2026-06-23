import { Body, Controller, Get, HttpCode, HttpStatus, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';

@ApiTags('Settings')
@ApiBearerAuth()
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get workspace settings' })
  getWorkspace() {
    return this.settingsService.getWorkspace();
  }

  @Patch()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update workspace settings' })
  updateWorkspace(@Body() dto: UpdateWorkspaceDto) {
    return this.settingsService.updateWorkspace(dto);
  }
}
