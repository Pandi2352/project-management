import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsMongoId, IsOptional } from 'class-validator';

export class QueryStoryDto {
  @ApiPropertyOptional({ description: 'Filter by project (required in practice)' })
  @IsOptional()
  @IsMongoId()
  projectId?: string;

  @ApiPropertyOptional({ description: 'Filter by epic' })
  @IsOptional()
  @IsMongoId()
  epicId?: string;

  @ApiPropertyOptional({
    description: 'Filter by sprint id, or "backlog" for stories with no sprint',
  })
  @IsOptional()
  sprintId?: string;

  @ApiPropertyOptional({ description: 'Filter unassigned-to-sprint (backlog)' })
  @IsOptional()
  @IsIn(['true', 'false'])
  backlog?: string;
}
