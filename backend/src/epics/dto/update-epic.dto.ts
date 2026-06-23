import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateEpicDto } from './create-epic.dto';

export class UpdateEpicDto extends PartialType(
  OmitType(CreateEpicDto, ['projectId'] as const),
) {}
