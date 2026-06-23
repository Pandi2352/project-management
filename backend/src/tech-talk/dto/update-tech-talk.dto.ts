import { PartialType } from '@nestjs/swagger';
import { CreateTechTalkDto } from './create-tech-talk.dto';

export class UpdateTechTalkDto extends PartialType(CreateTechTalkDto) {}
