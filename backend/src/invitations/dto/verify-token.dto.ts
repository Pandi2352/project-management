import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class VerifyTokenDto {
  @ApiProperty({ description: 'Raw invite token to validate' })
  @IsString()
  @IsNotEmpty({ message: 'Token is required' })
  token: string;
}
