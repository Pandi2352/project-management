import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString, MaxLength, IsDateString } from 'class-validator';
import { RELEASE_STATUSES } from '../schemas/release.schema';
import type { ReleaseStatus } from '../schemas/release.schema';

export class CreateReleaseDto {
  @ApiProperty({ example: 'v1.0.0' })
  @IsString()
  @IsNotEmpty({ message: 'Release name is required' })
  @MaxLength(60)
  name: string;

  @ApiPropertyOptional({ example: 'First official launch version' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ enum: RELEASE_STATUSES, default: 'UNRELEASED' })
  @IsOptional()
  @IsEnum(RELEASE_STATUSES)
  status?: ReleaseStatus;

  @ApiProperty({ description: 'Project id this release belongs to' })
  @IsMongoId({ message: 'A valid projectId is required' })
  projectId: string;

  @ApiPropertyOptional({ example: '2026-06-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString({}, { message: 'startDate must be a valid ISO date string' })
  startDate?: string | null;

  @ApiPropertyOptional({ example: '2026-06-15T00:00:00.000Z' })
  @IsOptional()
  @IsDateString({}, { message: 'releaseDate must be a valid ISO date string' })
  releaseDate?: string | null;
}
