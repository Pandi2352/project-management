import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { PROJECT_STATUSES } from '../schemas/project.schema';
import type { ProjectStatus } from '../schemas/project.schema';

export class QueryProjectDto {
  @ApiPropertyOptional({
    description: 'Free-text search across key, name, client and email',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: PROJECT_STATUSES,
    description: 'Filter by workflow status',
  })
  @IsOptional()
  @IsEnum(PROJECT_STATUSES, {
    message: `Status must be one of: ${PROJECT_STATUSES.join(', ')}`,
  })
  status?: ProjectStatus;

  @ApiPropertyOptional({
    description: 'Filter to projects assigned to this user id ("My Projects")',
  })
  @IsOptional()
  @IsString()
  assigneeId?: string;

  @ApiPropertyOptional({
    description: 'When true, only return projects with no assignee',
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  unassigned?: boolean;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;
}
