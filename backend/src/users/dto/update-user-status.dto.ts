import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

/** Only ACTIVE/DISABLED are settable here; INVITED is owned by the invite flow. */
export class UpdateUserStatusDto {
  @ApiProperty({ enum: ['ACTIVE', 'DISABLED'] })
  @IsIn(['ACTIVE', 'DISABLED'], {
    message: 'Status must be ACTIVE or DISABLED',
  })
  status: 'ACTIVE' | 'DISABLED';
}
