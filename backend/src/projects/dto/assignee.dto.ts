import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class AssigneeDto {
  @ApiProperty({ example: '1', description: 'User id of the project manager' })
  @IsString()
  @IsNotEmpty({ message: 'Assignee id is required' })
  id: string;

  @ApiProperty({ example: 'Jason Brooks' })
  @IsString()
  @IsNotEmpty({ message: 'Assignee name is required' })
  name: string;

  @ApiProperty({ example: 'jason.brooks@sprintiq.com' })
  @IsEmail({}, { message: 'Assignee email must be a valid email address' })
  email: string;
}
