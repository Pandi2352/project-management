import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateInvitationDto {
  @ApiProperty({ example: 'new.user@company.com' })
  @IsEmail({}, { message: 'A valid email is required' })
  email: string;

  @ApiPropertyOptional({ example: 'Jane Doe', description: "Invitee's full name" })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;

  @ApiProperty({ example: 'DEVELOPER', description: 'Role key to assign' })
  @IsString()
  @IsNotEmpty({ message: 'Role is required' })
  role: string;
}
