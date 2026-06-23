import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsMongoId, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateSprintDto {
  @ApiProperty({ example: 'Sprint 1' })
  @IsString()
  @IsNotEmpty({ message: 'Sprint name is required' })
  @MaxLength(80)
  name: string;

  @ApiPropertyOptional({ example: 'Ship the checkout flow' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  goal?: string;

  @ApiProperty({ description: 'Project id this sprint belongs to' })
  @IsMongoId({ message: 'A valid projectId is required' })
  projectId: string;

  @ApiPropertyOptional({ example: '2026-06-16' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-06-30' })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}
