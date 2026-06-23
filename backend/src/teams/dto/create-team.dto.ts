import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class TeamMemberDto {
  @ApiProperty({ example: '64f8c9b2f1a2b3c4d5e6f7a8' })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ example: 'Alice Smith' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'alice@example.com' })
  @IsString()
  @IsNotEmpty()
  email: string;
}

export class CreateTeamDto {
  @ApiProperty({ example: 'Alpha Squad' })
  @IsString()
  @IsNotEmpty({ message: 'Team name is required' })
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: 'Frontend development team' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ type: [TeamMemberDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TeamMemberDto)
  members?: TeamMemberDto[];

  @ApiPropertyOptional({ description: 'userId of the team lead, or null' })
  @IsOptional()
  @IsString()
  leadUserId?: string | null;

  @ApiPropertyOptional({ example: 'Core team guidelines & notes' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiPropertyOptional({ example: 'blue' })
  @IsOptional()
  @IsString()
  notesColor?: string;
}
