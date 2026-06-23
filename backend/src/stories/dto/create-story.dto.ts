import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { STORY_PRIORITIES, STORY_STATUSES } from '../schemas/story.schema';
import type { StoryPriority, StoryStatus } from '../schemas/story.schema';

export class CreateStoryDto {
  @ApiProperty({ example: 'As a user I can reset my password' })
  @IsString()
  @IsNotEmpty({ message: 'Story title is required' })
  @MaxLength(160)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  description?: string;

  @ApiProperty({ description: 'Project id this story belongs to' })
  @IsMongoId({ message: 'A valid projectId is required' })
  projectId: string;

  @ApiPropertyOptional({ enum: STORY_STATUSES })
  @IsOptional()
  @IsEnum(STORY_STATUSES)
  status?: StoryStatus;

  @ApiPropertyOptional({ enum: STORY_PRIORITIES })
  @IsOptional()
  @IsEnum(STORY_PRIORITIES)
  priority?: StoryPriority;

  @ApiPropertyOptional({ example: 5, minimum: 0, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  storyPoints?: number;

  @ApiPropertyOptional({ description: 'Epic id, or null for none' })
  @IsOptional()
  @IsMongoId()
  epicId?: string | null;

  @ApiPropertyOptional({ description: 'Sprint id, or null for backlog' })
  @IsOptional()
  @IsMongoId()
  sprintId?: string | null;

  @ApiPropertyOptional({ description: 'Assignee user id, or null' })
  @IsOptional()
  @IsMongoId()
  assigneeId?: string | null;
}
