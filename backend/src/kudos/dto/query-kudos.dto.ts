import { IsOptional, IsString } from 'class-validator';

export class QueryKudosDto {
  @IsOptional()
  @IsString()
  recipientId?: string;

  @IsOptional()
  @IsString()
  senderId?: string;
}
