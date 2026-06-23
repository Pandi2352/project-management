import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class StatsQueryDto {
  @ApiPropertyOptional({
    description:
      'User id used to compute the "My Projects" count. Temporary until auth is added.',
  })
  @IsOptional()
  @IsString()
  assigneeId?: string;
}
