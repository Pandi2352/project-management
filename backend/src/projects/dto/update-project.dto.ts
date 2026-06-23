import { PartialType } from '@nestjs/swagger';
import { CreateProjectDto } from './create-project.dto';

/**
 * All fields optional for PATCH. Inherits every validation rule from
 * CreateProjectDto, so any field provided is still validated the same way.
 */
export class UpdateProjectDto extends PartialType(CreateProjectDto) {}
