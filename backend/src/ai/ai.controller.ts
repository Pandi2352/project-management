import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { AiService } from './ai.service';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { PERMISSIONS } from '../auth/permissions';

class GenerateDto {
  @IsString()
  @IsNotEmpty()
  prompt: string;

  @IsOptional()
  @IsEnum(['short', 'medium', 'long'])
  size?: 'short' | 'medium' | 'long';

  @IsOptional()
  @IsEnum(['professional', 'casual', 'technical'])
  tone?: 'professional' | 'casual' | 'technical';

  @IsOptional()
  @IsString()
  instructions?: string;
}

class GenerateResponse {
  title: string;
  content: string;
  tags: string[];
}

@ApiTags('AI')
@ApiBearerAuth()
@Controller('tech-talk')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('generate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.TECHTALK_CREATE)
  @ApiOperation({ summary: 'Generate a tech talk post using AI' })
  @ApiOkResponse({ description: 'Generated post content' })
  async generate(@Body() dto: GenerateDto): Promise<GenerateResponse> {
    return this.aiService.generateTechTalkPost(dto.prompt, dto.size, dto.tone, dto.instructions);
  }
}
