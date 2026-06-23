import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Bug, BugDocument } from './schemas/bug.schema';
import { CreateBugDto } from './dto/create-bug.dto';
import { UpdateBugDto } from './dto/update-bug.dto';
import { EventsGateway } from '../realtime/events.gateway';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class BugsService {
  constructor(
    @InjectModel(Bug.name)
    private readonly bugModel: Model<BugDocument>,
    private readonly events: EventsGateway,
    private readonly notifications: NotificationsService,
  ) {}

  async create(createBugDto: CreateBugDto): Promise<Bug> {
    const newBug = new this.bugModel(createBugDto);
    const saved = await newBug.save();
    const bug = await this.findOne(saved.id);
    this.events.emitToProject(String(createBugDto.projectId), 'bug:changed', {
      action: 'created',
      bugId: saved.id,
      projectId: String(createBugDto.projectId),
    });
    return bug;
  }

  async findAll(projectId: string): Promise<Bug[]> {
    return this.bugModel
      .find({ projectId })
      .populate('assigneeId', 'name email')
      .sort({ createdAt: -1 })
      .exec();
  }

  /** Cross-project, paginated bug search with optional filters (global Filters page). */
  async search(filters: {
    q?: string;
    status?: string;
    severity?: string;
    assigneeId?: string;
    projectId?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: any[]; total: number; page: number; limit: number; totalPages: number }> {
    const query: Record<string, unknown> = {};
    if (filters.q) query.title = { $regex: filters.q.trim(), $options: 'i' };
    if (filters.status) query.status = filters.status;
    if (filters.severity) query.severity = filters.severity;
    if (filters.assigneeId) query.assigneeId = filters.assigneeId;
    if (filters.projectId) query.projectId = filters.projectId;

    const limit = Math.min(Math.max(Number(filters.limit) || 10, 1), 100);
    const page = Math.max(Number(filters.page) || 1, 1);

    const [total, rows] = await Promise.all([
      this.bugModel.countDocuments(query),
      this.bugModel
        .find(query)
        .populate({ path: 'assigneeId', select: 'name email' })
        .populate({ path: 'projectId', select: 'key name' })
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
    ]);

    const items = rows.map((b: any) => ({
      id: b._id.toString(),
      title: b.title,
      status: b.status,
      severity: b.severity,
      projectId: b.projectId?._id ? b.projectId._id.toString() : String(b.projectId ?? ''),
      projectKey: b.projectId?.key ?? '',
      projectName: b.projectId?.name ?? '',
      assigneeName: b.assigneeId?.name ?? null,
      updatedAt: b.updatedAt ?? null,
    }));

    return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
  }

  async findOne(id: string): Promise<Bug> {
    const bug = await this.bugModel
      .findById(id)
      .populate('assigneeId', 'name email')
      .exec();
    if (!bug) {
      throw new NotFoundException(`Bug with ID "${id}" not found`);
    }
    return bug;
  }

  async update(id: string, updateBugDto: UpdateBugDto): Promise<Bug> {
    const original = await this.bugModel.findById(id).exec();
    const updated = await this.bugModel
      .findByIdAndUpdate(id, updateBugDto, { new: true })
      .populate('assigneeId', 'name email')
      .exec();
    if (!updated) {
      throw new NotFoundException(`Bug with ID "${id}" not found`);
    }

    // Notify on bug (re)assignment.
    try {
      if (
        updateBugDto.assigneeId !== undefined &&
        updateBugDto.assigneeId !== null &&
        String(original?.assigneeId ?? '') !== String(updateBugDto.assigneeId)
      ) {
        await this.notifications.notify(updateBugDto.assigneeId, 'taskAssigned', {
          title: 'Bug Assigned',
          emailSubject: `You were assigned a ${updated.severity} bug`,
          message: `You have been assigned to bug: "${updated.title}" (${updated.severity})`,
          type: 'ASSIGNMENT',
          link: `/projects/${updated.projectId}`,
        });
      }
    } catch {
      // best-effort
    }

    this.events.emitToProject(String(updated.projectId), 'bug:changed', {
      action: 'updated',
      bugId: updated.id,
      projectId: String(updated.projectId),
    });
    return updated;
  }

  async remove(id: string): Promise<{ id: string; deleted: true }> {
    const deleted = await this.bugModel.findByIdAndDelete(id).exec();
    if (!deleted) {
      throw new NotFoundException(`Bug with ID "${id}" not found`);
    }
    this.events.emitToProject(String(deleted.projectId), 'bug:changed', {
      action: 'deleted',
      bugId: id,
      projectId: String(deleted.projectId),
    });
    return { id, deleted: true };
  }
}
