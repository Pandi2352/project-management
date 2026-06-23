import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  IsDateString,
} from 'class-validator';
import { TASK_STATUSES, TASK_PRIORITIES } from '../schemas/task.schema';
import type { TaskStatus, TaskPriority } from '../schemas/task.schema';

export class CreateTaskDto {
  @ApiProperty({ example: 'Implement login screen' })
  @IsString()
  @IsNotEmpty({ message: 'Title is required' })
  @MaxLength(150, { message: 'Title must be at most 150 characters' })
  title: string;

  @ApiPropertyOptional({ example: 'Create inputs and buttons for logging in' })
  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'Description must be at most 2000 characters' })
  description?: string;

  @ApiPropertyOptional({ enum: TASK_STATUSES, default: 'TODO' })
  @IsOptional()
  @IsEnum(TASK_STATUSES, {
    message: `Status must be one of: ${TASK_STATUSES.join(', ')}`,
  })
  status?: TaskStatus;

  @ApiPropertyOptional({ enum: TASK_PRIORITIES, default: 'MEDIUM' })
  @IsOptional()
  @IsEnum(TASK_PRIORITIES, {
    message: `Priority must be one of: ${TASK_PRIORITIES.join(', ')}`,
  })
  priority?: TaskPriority;

  @ApiProperty({ example: '64f8c9b2f1a2b3c4d5e6f7a8' })
  @IsString()
  @IsNotEmpty({ message: 'ProjectId is required' })
  projectId: string;

  @ApiPropertyOptional({ example: '64f8c9b2f1a2b3c4d5e6f7a8' })
  @IsOptional()
  @IsString()
  assigneeId?: string;

  @ApiPropertyOptional({ description: 'Parent story id, or null for standalone' })
  @IsOptional()
  @IsString()
  storyId?: string | null;

  @ApiPropertyOptional({ description: 'Sprint id, or null for backlog' })
  @IsOptional()
  @IsString()
  sprintId?: string | null;

  @ApiPropertyOptional({ description: 'Flagged for attention' })
  @IsOptional()
  @IsBoolean()
  flagged?: boolean;

  @ApiPropertyOptional({ type: [String], description: 'Free-text labels' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  labels?: string[];

  @ApiPropertyOptional({ description: 'Cover gradient key' })
  @IsOptional()
  @IsString()
  cover?: string;

  @ApiPropertyOptional({ description: 'Custom field values keyed by field key' })
  @IsOptional()
  @IsObject()
  customFields?: Record<string, unknown>;

  @ApiPropertyOptional({ description: 'Archived (hidden from board)' })
  @IsOptional()
  @IsBoolean()
  archived?: boolean;

  @ApiPropertyOptional({ example: '2026-06-30T12:00:00.000Z' })
  @IsOptional()
  @IsDateString({}, { message: 'dueDate must be a valid ISO date string' })
  dueDate?: string;

  @ApiPropertyOptional({ type: [String], description: 'Task IDs that this task depends on' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dependencies?: string[];

  @ApiPropertyOptional({ description: 'Release id' })
  @IsOptional()
  @IsString()
  releaseId?: string | null;

  @ApiPropertyOptional({ description: 'List of subtasks' })
  @IsOptional()
  @IsArray()
  subtasks?: any[];

  @ApiPropertyOptional({ description: 'List of comments' })
  @IsOptional()
  @IsArray()
  comments?: any[];

  @ApiPropertyOptional({ description: 'List of work logs' })
  @IsOptional()
  @IsArray()
  workLogs?: any[];

  @ApiPropertyOptional({ description: 'List of history logs' })
  @IsOptional()
  @IsArray()
  history?: any[];
}
