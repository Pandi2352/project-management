import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateSprintDto } from './create-sprint.dto';

/** Update sprint fields. projectId is immutable, so it's omitted. */
export class UpdateSprintDto extends PartialType(
  OmitType(CreateSprintDto, ['projectId'] as const),
) {}
