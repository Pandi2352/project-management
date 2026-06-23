import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { BUG_STATUSES, BUG_SEVERITIES } from '../schemas/bug.schema';
import type { BugStatus, BugSeverity } from '../schemas/bug.schema';

export class CreateBugDto {
  @ApiProperty({ example: 'UI styling is broken on mobile views' })
  @IsString()
  @IsNotEmpty({ message: 'Title is required' })
  @MaxLength(150, { message: 'Title must be at most 150 characters' })
  title: string;

  @ApiPropertyOptional({ example: 'The right side overlaps with the viewport border.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'Description must be at most 2000 characters' })
  description?: string;

  @ApiPropertyOptional({ enum: BUG_STATUSES, default: 'OPEN' })
  @IsOptional()
  @IsEnum(BUG_STATUSES, {
    message: `Status must be one of: ${BUG_STATUSES.join(', ')}`,
  })
  status?: BugStatus;

  @ApiPropertyOptional({ enum: BUG_SEVERITIES, default: 'MEDIUM' })
  @IsOptional()
  @IsEnum(BUG_SEVERITIES, {
    message: `Severity must be one of: ${BUG_SEVERITIES.join(', ')}`,
  })
  severity?: BugSeverity;

  @ApiProperty({ example: '64f8c9b2f1a2b3c4d5e6f7a8' })
  @IsString()
  @IsNotEmpty({ message: 'ProjectId is required' })
  projectId: string;

  @ApiPropertyOptional({ example: '64f8c9b2f1a2b3c4d5e6f7a8' })
  @IsOptional()
  @IsString()
  assigneeId?: string;
}
