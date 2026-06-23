import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateSavedFilterDto {
  @ApiProperty({ example: 'My open high-priority tasks' })
  @IsString()
  @IsNotEmpty({ message: 'Filter name is required' })
  @MaxLength(80)
  name: string;

  @ApiProperty({ enum: ['tasks', 'bugs'], default: 'tasks' })
  @IsIn(['tasks', 'bugs'])
  type: string;

  @ApiPropertyOptional({ description: 'Filter criteria object' })
  @IsOptional()
  @IsObject()
  criteria?: Record<string, unknown>;
}
