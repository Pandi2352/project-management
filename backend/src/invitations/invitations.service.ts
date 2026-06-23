import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { randomBytes, createHash } from 'crypto';
import * as bcrypt from 'bcryptjs';
import {
  Invitation,
  InvitationDocument,
} from './schemas/invitation.schema';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { AcceptInvitationDto } from './dto/accept-invitation.dto';
import { QueryInvitationDto } from './dto/query-invitation.dto';
import { UsersService } from '../users/users.service';
import { RolesService } from '../roles/roles.service';
import { MailService } from '../mail/mail.service';

const INVITE_TTL_HOURS = 72;

export interface PaginatedInvitations {
  items: InvitationDocument[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Injectable()
export class InvitationsService {
  constructor(
    @InjectModel(Invitation.name)
    private readonly invitationModel: Model<InvitationDocument>,
    private readonly usersService: UsersService,
    private readonly rolesService: RolesService,
    private readonly mailService: MailService,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private expiry(): Date {
    return new Date(Date.now() + INVITE_TTL_HOURS * 60 * 60 * 1000);
  }

  /** Create + "send" an invite. Returns the invitation and the dev invite URL. */
  async create(dto: CreateInvitationDto, invitedBy: string | null) {
    const email = dto.email.toLowerCase();
    const roleKey = dto.role.toUpperCase();

    const role = await this.rolesService.findByKey(roleKey);
    if (!role) {
      throw new BadRequestException(`Unknown role "${dto.role}"`);
    }

    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new ConflictException('A user with this email already exists');
    }

    const pending = await this.invitationModel.findOne({
      email,
      status: 'PENDING',
    });
    if (pending) {
      throw new ConflictException(
        'An invite is already pending for this email — resend or revoke it',
      );
    }

    const rawToken = randomBytes(32).toString('hex');
    const invitation = await this.invitationModel.create({
      email,
      name: dto.name?.trim() ?? '',
      role: roleKey,
      tokenHash: this.hashToken(rawToken),
      status: 'PENDING',
      invitedBy,
      expiresAt: this.expiry(),
    });

    const inviteUrl = await this.mailService.sendInvite(
      email,
      roleKey,
      rawToken,
    );
    return { invitation, inviteUrl };
  }

  async findAll(query: QueryInvitationDto): Promise<PaginatedInvitations> {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit = query.limit && query.limit > 0 ? query.limit : 10;
    const filter: Record<string, unknown> = {};
    if (query.status) filter.status = query.status;

    const [items, total] = await Promise.all([
      this.invitationModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.invitationModel.countDocuments(filter),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  /** Validate a raw token and return the email/role it is for. */
  async verify(token: string) {
    const invitation = await this.findValidPendingByToken(token);
    return {
      email: invitation.email,
      name: invitation.name,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
    };
  }

  /** Accept an invite: create the user account and mark the invite accepted. */
  async accept(dto: AcceptInvitationDto) {
    const invitation = await this.findValidPendingByToken(dto.token);

    // Guard against an account having been created in the meantime.
    const existingUser = await this.usersService.findByEmail(invitation.email);
    if (existingUser) {
      throw new ConflictException('A user with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.usersService.create({
      name: dto.name.trim(),
      email: invitation.email,
      passwordHash,
      role: invitation.role,
      status: 'ACTIVE',
    });

    invitation.status = 'ACCEPTED';
    invitation.acceptedAt = new Date();
    await invitation.save();

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    };
  }

  async resend(id: string) {
    const invitation = await this.findByIdOrThrow(id);
    if (invitation.status !== 'PENDING') {
      throw new BadRequestException('Only pending invites can be resent');
    }

    const rawToken = randomBytes(32).toString('hex');
    invitation.tokenHash = this.hashToken(rawToken);
    invitation.expiresAt = this.expiry();
    await invitation.save();

    const inviteUrl = await this.mailService.sendInvite(
      invitation.email,
      invitation.role,
      rawToken,
    );
    return { invitation, inviteUrl };
  }

  async revoke(id: string) {
    const invitation = await this.findByIdOrThrow(id);
    if (invitation.status !== 'PENDING') {
      throw new BadRequestException('Only pending invites can be revoked');
    }
    invitation.status = 'REVOKED';
    await invitation.save();
    return invitation;
  }

  // --- helpers -------------------------------------------------------------

  private async findByIdOrThrow(id: string): Promise<InvitationDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invitation not found');
    }
    const invitation = await this.invitationModel.findById(id).exec();
    if (!invitation) throw new NotFoundException('Invitation not found');
    return invitation;
  }

  private async findValidPendingByToken(
    token: string,
  ): Promise<InvitationDocument> {
    const tokenHash = this.hashToken(token);
    const invitation = await this.invitationModel
      .findOne({ tokenHash })
      .select('+tokenHash')
      .exec();

    if (!invitation || invitation.status !== 'PENDING') {
      throw new BadRequestException('Invalid or already-used invite link');
    }
    if (invitation.expiresAt.getTime() < Date.now()) {
      invitation.status = 'EXPIRED';
      await invitation.save();
      throw new BadRequestException('This invite link has expired');
    }
    return invitation;
  }
}
