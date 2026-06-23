import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Project, ProjectDocument } from '../projects/schemas/project.schema';
import { Task, TaskDocument } from '../tasks/schemas/task.schema';
import { Bug, BugDocument } from '../bugs/schemas/bug.schema';
import { Sprint, SprintDocument } from '../sprints/schemas/sprint.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import {
  Notification,
  NotificationDocument,
} from '../notifications/schemas/notification.schema';

export interface DashboardData {
  greeting: string;
  stats: {
    totalProjects: number;
    activeProjects: number;
    completedProjects: number;
    totalTasks: number;
    myTasks: number;
    completedTasks: number;
    totalBugs: number;
    openBugs: number;
    myBugs: number;
    totalMembers: number;
    activeMembers: number;
    totalBudget: number;
  };
  myTasks: TaskDocument[];
  myBugs: BugDocument[];
  activeSprints: {
    sprint: SprintDocument;
    projectName: string;
    totalTasks: number;
    completedTasks: number;
  }[];
  recentActivity: {
    id: string;
    type: 'TASK_CREATED' | 'TASK_UPDATED' | 'BUG_CREATED' | 'BUG_UPDATED' | 'PROJECT_CREATED';
    title: string;
    description: string;
    projectName?: string;
    createdAt: Date;
  }[];
  recentProjects: ProjectDocument[];
  notifications: NotificationDocument[];
  charts: {
    tasksByStatus: { label: string; count: number }[];
    bugsBySeverity: { label: string; count: number }[];
    projectsByStatus: { label: string; count: number }[];
    workload: { name: string; count: number }[];
    weeklyCompletion: { label: string; count: number }[];
  };
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(Task.name) private readonly taskModel: Model<TaskDocument>,
    @InjectModel(Bug.name) private readonly bugModel: Model<BugDocument>,
    @InjectModel(Sprint.name)
    private readonly sprintModel: Model<SprintDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<NotificationDocument>,
  ) {}

  async getDashboard(userId: string): Promise<DashboardData> {
    const hour = new Date().getHours();
    let greeting = 'Good evening';
    if (hour < 12) greeting = 'Good morning';
    else if (hour < 17) greeting = 'Good afternoon';

    const sevenDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    // Run all queries in parallel for speed
    const [
      totalProjects,
      activeProjects,
      completedProjects,
      totalTasks,
      myTasksCount,
      completedTasks,
      totalBugs,
      openBugs,
      myBugsCount,
      totalMembers,
      activeMembers,
      budgetAgg,
      myTasks,
      myBugs,
      activeSprints,
      recentTasks,
      recentBugs,
      recentProjects,
      notifications,
      tasksByStatusAgg,
      bugsBySeverityAgg,
      projectsByStatusAgg,
      workloadAgg,
      weeklyAgg,
    ] = await Promise.all([
      // Stats
      this.projectModel.countDocuments({}),
      this.projectModel.countDocuments({ status: 'IN_PROGRESS' }),
      this.projectModel.countDocuments({ status: 'DONE' }),
      this.taskModel.countDocuments({ archived: { $ne: true } }),
      this.taskModel.countDocuments({
        assigneeId: userId,
        archived: { $ne: true },
        status: { $ne: 'DONE' },
      }),
      this.taskModel.countDocuments({
        status: 'DONE',
        archived: { $ne: true },
      }),
      this.bugModel.countDocuments({}),
      this.bugModel.countDocuments({
        status: { $in: ['OPEN', 'IN_PROGRESS'] },
      }),
      this.bugModel.countDocuments({
        assigneeId: userId,
        status: { $in: ['OPEN', 'IN_PROGRESS'] },
      }),
      this.userModel.countDocuments({}),
      this.userModel.countDocuments({ status: 'ACTIVE' }),
      this.projectModel.aggregate<{ total: number }>([
        { $group: { _id: null, total: { $sum: '$budget' } } },
      ]),

      // My Tasks (limit 10, most recent first)
      this.taskModel
        .find({
          assigneeId: userId,
          archived: { $ne: true },
          status: { $ne: 'DONE' },
        })
        .sort({ updatedAt: -1 })
        .limit(10)
        .exec(),

      // My Bugs (limit 10)
      this.bugModel
        .find({
          assigneeId: userId,
          status: { $in: ['OPEN', 'IN_PROGRESS'] },
        })
        .sort({ updatedAt: -1 })
        .limit(10)
        .exec(),

      // Active sprints
      this.sprintModel
        .find({ status: 'ACTIVE' })
        .sort({ startDate: -1 })
        .limit(5)
        .exec(),

      // Recent tasks (for activity feed)
      this.taskModel
        .find({ archived: { $ne: true } })
        .sort({ updatedAt: -1 })
        .limit(8)
        .exec(),

      // Recent bugs (for activity feed)
      this.bugModel.find({}).sort({ updatedAt: -1 }).limit(5).exec(),

      // Recent projects
      this.projectModel.find({}).sort({ createdAt: -1 }).limit(5).exec(),

      // Notifications for current user
      this.notificationModel
        .find({ userId })
        .sort({ createdAt: -1 })
        .limit(10)
        .exec(),

      // ── Chart aggregations ──
      this.taskModel.aggregate<{ _id: string; count: number }>([
        { $match: { archived: { $ne: true } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      this.bugModel.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$severity', count: { $sum: 1 } } },
      ]),
      this.projectModel.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      this.taskModel.aggregate<{ _id: unknown; count: number }>([
        { $match: { archived: { $ne: true }, status: { $ne: 'DONE' }, assigneeId: { $ne: null } } },
        { $group: { _id: '$assigneeId', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      this.taskModel.aggregate<{ _id: string; count: number }>([
        { $match: { status: 'DONE', updatedAt: { $gte: sevenDaysAgo } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$updatedAt' } }, count: { $sum: 1 } } },
      ]),
    ]);

    // Enrich active sprints with task counts and project names
    const enrichedSprints = await Promise.all(
      activeSprints.map(async (sprint) => {
        const sprintIdStr = sprint._id.toString();
        const [totalSprintTasks, completedSprintTasks, project] =
          await Promise.all([
            this.taskModel.countDocuments({
              sprintId: sprintIdStr,
              archived: { $ne: true },
            } as any),
            this.taskModel.countDocuments({
              sprintId: sprintIdStr,
              status: 'DONE',
              archived: { $ne: true },
            } as any),
            this.projectModel.findById(sprint.projectId, { name: 1 }).exec(),
          ]);

        return {
          sprint,
          projectName: project?.name ?? 'Unknown Project',
          totalTasks: totalSprintTasks,
          completedTasks: completedSprintTasks,
        };
      }),
    );

    // Build activity feed from recent tasks and bugs
    const projectIds = [
      ...new Set([
        ...recentTasks.map((t) => t.projectId?.toString()),
        ...recentBugs.map((b) => b.projectId?.toString()),
      ]),
    ].filter(Boolean);

    const projectMap = new Map<string, string>();
    if (projectIds.length > 0) {
      const projects = await this.projectModel
        .find({ _id: { $in: projectIds } }, { name: 1 })
        .exec();
      projects.forEach((p) => projectMap.set(p._id.toString(), p.name));
    }

    const recentActivity = [
      ...recentTasks.map((t) => ({
        id: t._id.toString(),
        type: 'TASK_UPDATED' as const,
        title: t.title,
        description: `Task ${t.key || ''} — ${t.status.replace(/_/g, ' ').toLowerCase()}`,
        projectName: projectMap.get(t.projectId?.toString()) || '',
        createdAt: (t as any).updatedAt || (t as any).createdAt,
      })),
      ...recentBugs.map((b) => ({
        id: b._id.toString(),
        type: 'BUG_UPDATED' as const,
        title: b.title,
        description: `Bug — ${b.severity} severity, ${b.status.toLowerCase()}`,
        projectName: projectMap.get(b.projectId?.toString()) || '',
        createdAt: (b as any).updatedAt || (b as any).createdAt,
      })),
    ]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .slice(0, 10);

    // ── Build chart datasets ──
    const toMap = (agg: { _id: string; count: number }[]) =>
      new Map(agg.map((a) => [a._id, a.count]));

    const tStatus = toMap(tasksByStatusAgg);
    const tasksByStatus = [
      ['TODO', 'To Do'],
      ['IN_PROGRESS', 'In Progress'],
      ['IN_REVIEW', 'In Review'],
      ['DONE', 'Done'],
    ].map(([k, label]) => ({ label, count: tStatus.get(k) ?? 0 }));

    const bSev = toMap(bugsBySeverityAgg);
    const bugsBySeverity = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((k) => ({
      label: k.charAt(0) + k.slice(1).toLowerCase(),
      count: bSev.get(k) ?? 0,
    }));

    const pStatus = toMap(projectsByStatusAgg);
    const projectsByStatus = [
      ['BACKLOG', 'Backlog'],
      ['TODO', 'To Do'],
      ['IN_PROGRESS', 'In Progress'],
      ['IN_REVIEW', 'In Review'],
      ['DONE', 'Done'],
      ['CANCELLED', 'Cancelled'],
    ].map(([k, label]) => ({ label, count: pStatus.get(k) ?? 0 }));

    // Workload: map top assignee ids → names
    const workloadIds = workloadAgg.map((w) => String(w._id));
    const workloadUsers = workloadIds.length
      ? await this.userModel.find({ _id: { $in: workloadIds } }, { name: 1 }).exec()
      : [];
    const nameById = new Map(workloadUsers.map((u) => [u._id.toString(), u.name]));
    const workload = workloadAgg.map((w) => ({
      name: nameById.get(String(w._id)) ?? 'Unknown',
      count: w.count,
    }));

    // Weekly completion: fill a 7-day series (oldest → today)
    const weekMap = toMap(weeklyAgg);
    const weeklyCompletion: { label: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      weeklyCompletion.push({
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        count: weekMap.get(key) ?? 0,
      });
    }

    return {
      greeting,
      charts: {
        tasksByStatus,
        bugsBySeverity,
        projectsByStatus,
        workload,
        weeklyCompletion,
      },
      stats: {
        totalProjects,
        activeProjects,
        completedProjects,
        totalTasks,
        myTasks: myTasksCount,
        completedTasks,
        totalBugs,
        openBugs,
        myBugs: myBugsCount,
        totalMembers,
        activeMembers,
        totalBudget: budgetAgg[0]?.total ?? 0,
      },
      myTasks,
      myBugs,
      activeSprints: enrichedSprints,
      recentActivity,
      recentProjects,
      notifications,
    };
  }
}
