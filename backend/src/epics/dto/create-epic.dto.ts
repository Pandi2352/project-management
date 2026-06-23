import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { EPIC_STATUSES } from '../schemas/epic.schema';
import type { EpicStatus } from '../schemas/epic.schema';

export class CreateEpicDto {
  @ApiProperty({ example: 'Checkout revamp' })
  @IsString()
  @IsNotEmpty({ message: 'Epic title is required' })
  @MaxLength(120)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiProperty({ description: 'Project id this epic belongs to' })
  @IsMongoId({ message: 'A valid projectId is required' })
  projectId: string;

  @ApiPropertyOptional({ enum: EPIC_STATUSES })
  @IsOptional()
  @IsEnum(EPIC_STATUSES)
  status?: EpicStatus;

  @ApiPropertyOptional({ example: '#6366f1' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  color?: string;
}
