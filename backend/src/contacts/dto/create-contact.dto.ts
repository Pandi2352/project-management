import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { CONTACT_STATUSES } from '../schemas/contact.schema';
import type { ContactStatus } from '../schemas/contact.schema';

export class CreateContactDto {
  @ApiProperty({ example: 'Alice Smith' })
  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  @MaxLength(100, { message: 'Name must be at most 100 characters' })
  name: string;

  @ApiProperty({ example: 'alice@example.com' })
  @IsEmail({}, { message: 'Email must be a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email: string;

  @ApiPropertyOptional({ example: '+1 (555) 019-2834' })
  @IsOptional()
  @IsString()
  @MaxLength(30, { message: 'Phone must be at most 30 characters' })
  phone?: string;

  @ApiPropertyOptional({ example: 'Acme Corporation' })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Company must be at most 100 characters' })
  company?: string;

  @ApiPropertyOptional({ example: 'Account Manager' })
  @IsOptional()
  @IsString()
  @MaxLength(80, { message: 'Job title must be at most 80 characters' })
  jobTitle?: string;

  @ApiPropertyOptional({
    enum: CONTACT_STATUSES,
    default: 'CONTACT',
    description: 'Contact status',
  })
  @IsOptional()
  @IsEnum(CONTACT_STATUSES, {
    message: `Status must be one of: ${CONTACT_STATUSES.join(', ')}`,
  })
  status?: ContactStatus;

  @ApiPropertyOptional({ example: 'Referred by Bob.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: 'Notes must be at most 1000 characters' })
  notes?: string;

  @ApiPropertyOptional({ example: '64f8c9b2f1a2b3c4d5e6f7a8' })
  @IsOptional()
  @IsString()
  projectId?: string;
}
