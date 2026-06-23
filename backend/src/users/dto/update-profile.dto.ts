import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Jane Doe' })
  @IsOptional()
  @IsString()
  @MaxLength(80, { message: 'Name must be at most 80 characters' })
  name?: string;

  @ApiPropertyOptional({ example: 'https://…/avatar.png' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  avatarUrl?: string;

  @ApiPropertyOptional({ example: { theme: 'royal-indigo', font: 'jakarta' } })
  @IsOptional()
  @IsObject()
  preferences?: { theme?: string; font?: string };

  @ApiPropertyOptional({ example: { taskAssigned: { email: true, push: true, inApp: true } } })
  @IsOptional()
  @IsObject()
  notificationPreferences?: Record<string, { email: boolean; push: boolean; inApp: boolean }>;
}
