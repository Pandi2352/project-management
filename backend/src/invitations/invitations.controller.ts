import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { InvitationsService } from './invitations.service';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { AcceptInvitationDto } from './dto/accept-invitation.dto';
import { VerifyTokenDto } from './dto/verify-token.dto';
import { QueryInvitationDto } from './dto/query-invitation.dto';
import { Public } from '../auth/decorators/public.decorator';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PERMISSIONS } from '../auth/permissions';

@ApiTags('Invitations')
@Controller('invitations')
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post()
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.USER_INVITE)
  @ApiOperation({ summary: 'Create and send an invite' })
  create(
    @Body() dto: CreateInvitationDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.invitationsService.create(dto, userId);
  }

  @Get()
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.USER_READ)
  @ApiOperation({ summary: 'List invitations (paginated, optional status)' })
  findAll(@Query() query: QueryInvitationDto) {
    return this.invitationsService.findAll(query);
  }

  @Post(':id/resend')
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.USER_INVITE)
  @ApiOperation({ summary: 'Resend a pending invite (new token + expiry)' })
  resend(@Param('id') id: string) {
    return this.invitationsService.resend(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.USER_INVITE)
  @ApiOperation({ summary: 'Revoke a pending invite' })
  revoke(@Param('id') id: string) {
    return this.invitationsService.revoke(id);
  }

  // --- public (no auth) ----------------------------------------------------

  @Public()
  @Get('verify')
  @ApiOperation({ summary: 'Validate an invite token (public)' })
  @ApiOkResponse({ description: 'Email and role the invite is for' })
  verify(@Query() query: VerifyTokenDto) {
    return this.invitationsService.verify(query.token);
  }

  @Public()
  @Post('accept')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Accept an invite and create the account (public)' })
  accept(@Body() dto: AcceptInvitationDto) {
    return this.invitationsService.accept(dto);
  }
}
