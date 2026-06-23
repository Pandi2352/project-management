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
import { IsNotEmpty, IsString } from 'class-validator';
import { TechTalkService } from './tech-talk.service';
import { CreateTechTalkDto } from './dto/create-tech-talk.dto';
import { UpdateTechTalkDto } from './dto/update-tech-talk.dto';
import { QueryTechTalkDto } from './dto/query-tech-talk.dto';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/decorators/current-user.decorator';
import { PERMISSIONS } from '../auth/permissions';
import { AiService } from '../ai/ai.service';

class AskAiDto {
  @IsString()
  @IsNotEmpty()
  question: string;
}

@ApiTags('Tech Talk')
@ApiBearerAuth()
@Controller('tech-talk')
export class TechTalkController {
  constructor(
    private readonly techTalkService: TechTalkService,
    private readonly aiService: AiService,
  ) {}

  @Post()
  @RequirePermissions(PERMISSIONS.TECHTALK_CREATE)
  @ApiOperation({ summary: 'Create a new tech talk post' })
  @ApiCreatedResponse({ description: 'Post created successfully' })
  create(@Body() dto: CreateTechTalkDto, @CurrentUser() user: AuthUser) {
    const author = { userId: user.id, name: user.name || user.email, email: user.email };
    return this.techTalkService.create(dto, author);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.TECHTALK_READ)
  @ApiOperation({ summary: 'List all tech talk posts' })
  @ApiOkResponse({ description: 'List of posts' })
  findAll(@Query() query: QueryTechTalkDto) {
    return this.techTalkService.findAll(query);
  }

  @Get('trending')
  @RequirePermissions(PERMISSIONS.TECHTALK_CREATE)
  @ApiOperation({ summary: 'Get trending tech topics for the day' })
  @ApiOkResponse({ description: 'List of trending topics' })
  async trending(@Query('page') page?: number) {
    const topics = await this.aiService.generateTrendingTopics(page || 1);
    return { topics };
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.TECHTALK_READ)
  @ApiOperation({ summary: 'Get a single post by id' })
  @ApiOkResponse({ description: 'The post details' })
  @ApiNotFoundResponse({ description: 'Post not found' })
  findOne(@Param('id') id: string) {
    return this.techTalkService.findOne(id);
  }

  @Post(':id/ask-ai')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.TECHTALK_READ)
  @ApiOperation({ summary: 'Ask AI a question about a post' })
  async askAi(@Param('id') id: string, @Body() dto: AskAiDto) {
    const post = await this.techTalkService.findOne(id);
    const answer = await this.aiService.answerPostQuestion(post.title, post.content, dto.question);
    return { answer };
  }

  @Get(':id/suggested-questions')
  @RequirePermissions(PERMISSIONS.TECHTALK_READ)
  @ApiOperation({ summary: 'Get AI-suggested questions for a post' })
  async suggestedQuestions(@Param('id') id: string) {
    const post = await this.techTalkService.findOne(id);
    const questions = await this.aiService.suggestQuestions(post.title, post.content);
    return { questions };
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.TECHTALK_UPDATE)
  @ApiOperation({ summary: 'Update your own post' })
  @ApiOkResponse({ description: 'Post updated successfully' })
  @ApiNotFoundResponse({ description: 'Post not found' })
  update(@Param('id') id: string, @Body() dto: UpdateTechTalkDto, @CurrentUser() user: AuthUser) {
    return this.techTalkService.update(id, dto, user.id);
  }

  @Post(':id/like')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.TECHTALK_READ)
  @ApiOperation({ summary: 'Like a post' })
  like(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.techTalkService.like(id, user.id);
  }

  @Post(':id/unlike')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.TECHTALK_READ)
  @ApiOperation({ summary: 'Unlike a post' })
  unlike(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.techTalkService.unlike(id, user.id);
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.TECHTALK_UPDATE)
  @ApiOperation({ summary: 'Publish a draft post' })
  @ApiOkResponse({ description: 'Post published' })
  publish(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.techTalkService.publish(id, user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.TECHTALK_DELETE)
  @ApiOperation({ summary: 'Delete your own post' })
  @ApiOkResponse({ description: 'Post deleted successfully' })
  @ApiNotFoundResponse({ description: 'Post not found' })
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.techTalkService.remove(id, user.id);
  }
}
