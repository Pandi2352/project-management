import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { PROJECT_STATUSES } from '../schemas/project.schema';
import type { ProjectStatus } from '../schemas/project.schema';
import { AssigneeDto } from './assignee.dto';

export class CreateProjectDto {
  @ApiProperty({ example: 'Cloud Infrastructure Migration' })
  @IsString()
  @IsNotEmpty({ message: 'Project name is required' })
  @MaxLength(120, { message: 'Project name must be at most 120 characters' })
  name: string;

  @ApiProperty({ example: 'Zenith Global Solutions' })
  @IsString()
  @IsNotEmpty({ message: 'Client / company name is required' })
  @MaxLength(120, { message: 'Client name must be at most 120 characters' })
  client: string;

  @ApiProperty({ example: 'contact@zenithglobal.com' })
  @IsEmail({}, { message: 'Client email must be a valid email address' })
  @IsNotEmpty({ message: 'Client email is required' })
  email: string;

  @ApiPropertyOptional({ example: '+1 (415) 555-0192' })
  @IsOptional()
  @IsString()
  @MaxLength(40, { message: 'Phone must be at most 40 characters' })
  phone?: string;

  @ApiPropertyOptional({
    enum: PROJECT_STATUSES,
    default: 'TODO',
    description: 'Initial workflow status',
  })
  @IsOptional()
  @IsEnum(PROJECT_STATUSES, {
    message: `Status must be one of: ${PROJECT_STATUSES.join(', ')}`,
  })
  status?: ProjectStatus;

  @ApiPropertyOptional({
    type: AssigneeDto,
    nullable: true,
    description: 'Assigned project manager, or null/omitted if unassigned',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => AssigneeDto)
  assignee?: AssigneeDto | null;

  @ApiPropertyOptional({
    type: AssigneeDto,
    nullable: true,
    description: 'Assigned team lead, or null/omitted if unassigned',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => AssigneeDto)
  teamLead?: AssigneeDto | null;

  @ApiPropertyOptional({
    type: [AssigneeDto],
    description: 'Assigned developers',
  })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => AssigneeDto)
  developers?: AssigneeDto[];

  @ApiPropertyOptional({ example: 'default' })
  @IsOptional()
  @IsString()
  wallpaper?: string;

  @ApiProperty({ example: 125000, minimum: 0 })
  @IsNumber({}, { message: 'Budget must be a number' })
  @Min(0, { message: 'Budget must be a positive amount' })
  budget: number;

  @ApiPropertyOptional({ example: 'Phase 1 in progress.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'Notes must be at most 2000 characters' })
  notes?: string;

  @ApiPropertyOptional({
    description: 'Label catalogue: array of { name, color } objects',
    example: [{ name: 'Bug', color: 'red' }],
  })
  @IsOptional()
  @IsArray()
  labels?: { name: string; color: string }[];

  @ApiPropertyOptional({
    description: 'Custom field definitions: array of { key, label, type, options }',
    example: [{ key: 'env', label: 'Environment', type: 'select', options: ['Dev', 'Prod'] }],
  })
  @IsOptional()
  @IsArray()
  customFields?: {
    key: string;
    label: string;
    type: string;
    options?: string[];
  }[];
}
