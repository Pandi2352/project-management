import {
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Project, ProjectDocument } from './schemas/project.schema';
import { Counter, CounterDocument } from './schemas/counter.schema';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { QueryProjectDto } from './dto/query-project.dto';
import { NotificationsService } from '../notifications/notifications.service';

const PROJECT_KEY_COUNTER = 'project_key';

/** Collect the distinct member ids assigned to a project (PM, lead, devs). */
function memberIds(p: {
  assignee?: { id: string } | null;
  teamLead?: { id: string } | null;
  developers?: { id: string }[];
}): string[] {
  const ids = [
    p.assignee?.id,
    p.teamLead?.id,
    ...(p.developers ?? []).map((d) => d.id),
  ].filter(Boolean) as string[];
  return [...new Set(ids.map(String))];
}

export interface PaginatedProjects {
  items: ProjectDocument[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ProjectStats {
  total: number;
  myProjects: number;
  unassigned: number;
  inProgress: number;
  inReview: number;
  done: number;
  totalBudget: number;
}

@Injectable()
export class ProjectsService implements OnModuleInit {
  constructor(
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(Counter.name)
    private readonly counterModel: Model<CounterDocument>,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * On startup: seed sample data when the collection is empty (handy for a
   * fresh dev DB), then sync the key counter to the highest existing project
   * number so keys keep incrementing correctly across restarts.
   */
  async onModuleInit(): Promise<void> {
    const count = await this.projectModel.estimatedDocumentCount();
    if (count === 0) {
      await this.projectModel.insertMany(SEED_PROJECTS);
    }

    const existing = await this.counterModel.findOne({
      name: PROJECT_KEY_COUNTER,
    });
    if (existing) return;

    const projects = await this.projectModel.find({}, { key: 1 }).lean();
    const maxSeq = projects.reduce((max, p) => {
      const num = parseInt(String(p.key).replace('PRJ-', ''), 10);
      return Number.isNaN(num) ? max : Math.max(max, num);
    }, 0);

    await this.counterModel.updateOne(
      { name: PROJECT_KEY_COUNTER },
      { $setOnInsert: { seq: maxSeq } },
      { upsert: true },
    );
  }

  private async nextKey(): Promise<string> {
    const counter = await this.counterModel.findOneAndUpdate(
      { name: PROJECT_KEY_COUNTER },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    );
    return `PRJ-${counter.seq}`;
  }

  async create(dto: CreateProjectDto): Promise<ProjectDocument> {
    const key = await this.nextKey();
    const created = new this.projectModel({
      ...dto,
      assignee: dto.assignee ?? null,
      key,
    });
    const saved = await created.save();

    // Notify everyone assigned to the new project.
    for (const uid of memberIds(saved)) {
      await this.notifications.notify(uid, 'projectCreated', {
        title: 'Added to a new project',
        emailSubject: `You're on project ${saved.key} — ${saved.name}`,
        message: `You've been added to project ${saved.key}: "${saved.name}" (${saved.client}).`,
        type: 'SYSTEM',
        link: `/projects/${saved.id}`,
      });
    }

    return saved;
  }

  async findAll(
    query: QueryProjectDto,
    scopeUserId?: string | null,
  ): Promise<PaginatedProjects> {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit = query.limit && query.limit > 0 ? query.limit : 10;
    const filter = this.buildFilter(query);
    // Owner scoping: users without project:read:all only see their own.
    if (scopeUserId) filter['assignee.id'] = scopeUserId;

    const [items, total] = await Promise.all([
      this.projectModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.projectModel.countDocuments(filter),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  /**
   * Counts for the dashboard cards. `currentUserId` powers the "My Projects"
   * count. When `scopeUserId` is set (user lacks project:read:all) all counts
   * are restricted to that user's projects.
   */
  async getStats(
    currentUserId: string,
    scopeUserId?: string | null,
  ): Promise<ProjectStats> {
    const base: Record<string, unknown> = scopeUserId
      ? { 'assignee.id': scopeUserId }
      : {};

    const [total, unassigned, inProgress, inReview, done, myProjects, budget] =
      await Promise.all([
        this.projectModel.countDocuments(base),
        this.projectModel.countDocuments({ ...base, assignee: null }),
        this.projectModel.countDocuments({ ...base, status: 'IN_PROGRESS' }),
        this.projectModel.countDocuments({ ...base, status: 'IN_REVIEW' }),
        this.projectModel.countDocuments({ ...base, status: 'DONE' }),
        this.projectModel.countDocuments({
          ...base,
          'assignee.id': currentUserId,
        }),
        this.projectModel.aggregate<{ total: number }>([
          { $match: base },
          { $group: { _id: null, total: { $sum: '$budget' } } },
        ]),
      ]);

    return {
      total,
      myProjects,
      unassigned,
      inProgress,
      inReview,
      done,
      totalBudget: budget[0]?.total ?? 0,
    };
  }

  private buildFilter(query: QueryProjectDto): Record<string, unknown> {
    const filter: Record<string, unknown> = {};

    if (query.status) {
      filter.status = query.status;
    }

    if (query.assigneeId) {
      filter['assignee.id'] = query.assigneeId;
    }

    if (query.unassigned) {
      filter.assignee = null;
    }

    if (query.search?.trim()) {
      const term = query.search.trim();
      const regex = new RegExp(this.escapeRegex(term), 'i');
      filter.$or = [
        { key: regex },
        { name: regex },
        { client: regex },
        { email: regex },
      ];
    }

    return filter;
  }

  async findOne(id: string, scopeUserId?: string | null): Promise<ProjectDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException(`Project "${id}" not found`);
    }
    const project = await this.projectModel.findById(id).exec();
    if (!project) {
      throw new NotFoundException(`Project "${id}" not found`);
    }
    // Scoped users can only see their own projects (404, not 403, to avoid
    // leaking existence).
    if (scopeUserId && project.assignee?.id !== scopeUserId) {
      throw new NotFoundException(`Project "${id}" not found`);
    }
    return project;
  }

  async update(
    id: string,
    dto: UpdateProjectDto,
    scopeUserId?: string | null,
  ): Promise<ProjectDocument> {
    // findOne enforces existence + owner scope.
    const original = await this.findOne(id, scopeUserId);
    // `assignee: null` is a valid explicit unassign, so only normalise when the
    // key is present in the payload.
    const update: Record<string, unknown> = { ...dto };
    const updated = await this.projectModel
      .findByIdAndUpdate(id, update, { new: true, runValidators: true })
      .exec();
    if (!updated) {
      throw new NotFoundException(`Project "${id}" not found`);
    }

    // Notify members newly added to the project.
    try {
      const before = new Set(memberIds(original));
      const added = memberIds(updated).filter((uid) => !before.has(uid));
      for (const uid of added) {
        await this.notifications.notify(uid, 'projectUpdated', {
          title: 'Added to a project',
          emailSubject: `You're now on project ${updated.key}`,
          message: `You've been added to project ${updated.key}: "${updated.name}".`,
          type: 'SYSTEM',
          link: `/projects/${updated.id}`,
        });
      }
    } catch {
      // best-effort
    }

    return updated;
  }

  async remove(id: string): Promise<{ id: string; deleted: true }> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException(`Project "${id}" not found`);
    }
    const deleted = await this.projectModel.findByIdAndDelete(id).exec();
    if (!deleted) {
      throw new NotFoundException(`Project "${id}" not found`);
    }
    return { id, deleted: true };
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

/** Sample projects inserted on first run against an empty collection. */
const SEED_PROJECTS: Partial<Project>[] = [
  {
    key: 'PRJ-1',
    name: 'Cloud Infrastructure Migration',
    client: 'Zenith Global Solutions',
    email: 'contact@zenithglobal.com',
    phone: '+1 (415) 555-0192',
    status: 'IN_PROGRESS',
    assignee: { id: '1', name: 'Jason Brooks', email: 'jason.brooks@sprintiq.com' },
    budget: 125000,
    notes: 'Migrating legacy on-prem services to dynamic hybrid cloud.',
  },
  {
    key: 'PRJ-2',
    name: 'E-Commerce Mobile Application',
    client: 'NovaCore Technologies',
    email: 'dev@novacore.io',
    phone: '+1 (212) 555-7896',
    status: 'TODO',
    assignee: { id: '2', name: 'Lisa Patel', email: 'lisa.patel@sprintiq.com' },
    budget: 82000,
    notes: 'Designing iOS and Android application with custom checkout.',
  },
  {
    key: 'PRJ-3',
    name: 'Healthcare CRM Integration',
    client: 'Horizon Health Systems',
    email: 'info@horizonhealth.org',
    phone: '+1 (646) 789-4563',
    status: 'BACKLOG',
    assignee: { id: '3', name: 'Eric Nolan', email: 'eric.nolan@sprintiq.com' },
    budget: 150000,
    notes: 'Integrating EHR datasets with automated notification flows.',
  },
  {
    key: 'PRJ-4',
    name: 'Automated Security Audit Platform',
    client: 'Apex Cybersec',
    email: 'sec-audit@apexcyber.com',
    phone: '+1 (650) 412-9900',
    status: 'DONE',
    assignee: { id: '4', name: 'Sarah Lin', email: 'sarah.lin@sprintiq.com' },
    budget: 130000,
    notes: 'Security scanner dashboard completed. Handoff finished.',
  },
  {
    key: 'PRJ-5',
    name: 'Digital Media Analytics Dashboard',
    client: 'Blue Horizon Media',
    email: 'analytics@bluehorizon.net',
    phone: '+1 (818) 334-1290',
    status: 'IN_REVIEW',
    assignee: { id: '5', name: 'Tom Reynolds', email: 'tom.reynolds@sprintiq.com' },
    budget: 95000,
    notes: 'Real-time dashboard tracking cross-channel campaigns.',
  },
];
