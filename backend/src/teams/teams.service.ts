import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Team, TeamDocument } from './schemas/team.schema';
import { CreateTeamDto } from './dto/create-team.dto';
import { UpdateTeamDto } from './dto/update-team.dto';
import { QueryTeamDto } from './dto/query-team.dto';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class TeamsService {
  constructor(
    @InjectModel(Team.name) private readonly teamModel: Model<TeamDocument>,
    private readonly notifications: NotificationsService,
  ) {}

  private async notifyAdded(team: TeamDocument, userIds: string[]) {
    for (const uid of userIds) {
      await this.notifications.notify(uid, 'teamInvite', {
        title: 'Added to a team',
        emailSubject: `You've been added to the ${team.name} team`,
        message: `You've been added to the "${team.name}" team.`,
        type: 'SYSTEM',
        link: '/teams',
      });
    }
  }

  async create(dto: CreateTeamDto): Promise<TeamDocument> {
    const members = dto.members || [];
    // Only keep the lead if they're actually a member.
    const leadUserId =
      dto.leadUserId && members.some((m) => m.userId === dto.leadUserId)
        ? dto.leadUserId
        : null;
    const team = await this.teamModel.create({
      ...dto,
      members,
      leadUserId,
      memberCount: members.length,
    });
    await this.notifyAdded(team, members.map((m) => m.userId).filter(Boolean));
    return team;
  }

  async findAll(query: QueryTeamDto): Promise<TeamDocument[]> {
    const filter: Record<string, unknown> = {};
    if (query.search) {
      filter.name = { $regex: query.search, $options: 'i' };
    }
    return this.teamModel.find(filter).sort({ createdAt: -1 }).exec();
  }

  async findOne(id: string): Promise<TeamDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Team not found');
    const team = await this.teamModel.findById(id).exec();
    if (!team) throw new NotFoundException('Team not found');
    return team;
  }

  async update(id: string, dto: UpdateTeamDto): Promise<TeamDocument> {
    const team = await this.findOne(id);
    const beforeMembers = new Set((team.members ?? []).map((m) => String(m.userId)));
    if (dto.name !== undefined) team.name = dto.name;
    if (dto.description !== undefined) team.description = dto.description;
    if (dto.members !== undefined) {
      team.members = dto.members as any;
      team.memberCount = dto.members.length;
    }
    if (dto.leadUserId !== undefined) team.leadUserId = dto.leadUserId;
    if (dto.notes !== undefined) team.notes = dto.notes;
    if (dto.notesColor !== undefined) team.notesColor = dto.notesColor;
    // Ensure the lead is still a member after any member changes.
    if (team.leadUserId && !team.members.some((m) => m.userId === team.leadUserId)) {
      team.leadUserId = null;
    }
    await team.save();
    // Notify members newly added in this update.
    if (dto.members !== undefined) {
      const added = (team.members ?? [])
        .map((m) => String(m.userId))
        .filter((uid) => uid && !beforeMembers.has(uid));
      await this.notifyAdded(team, added);
    }
    return team;
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    const team = await this.findOne(id);
    await team.deleteOne();
    return { deleted: true };
  }
}
