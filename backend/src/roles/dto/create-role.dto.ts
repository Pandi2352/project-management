import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateRoleDto {
  @ApiProperty({ example: 'SUPPORT', description: 'Unique role key (UPPER_SNAKE)' })
  @IsString()
  @IsNotEmpty({ message: 'Role key is required' })
  @Matches(/^[A-Z][A-Z0-9_]*$/, {
    message: 'Key must be UPPER_SNAKE_CASE (e.g. SUPPORT_AGENT)',
  })
  key: string;

  @ApiProperty({ example: 'Support Agent' })
  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  @MaxLength(60)
  name: string;

  @ApiPropertyOptional({ example: 'Handles customer support tickets' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @ApiPropertyOptional({ type: [String], example: ['project:read:all'] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  permissions?: string[];
}
