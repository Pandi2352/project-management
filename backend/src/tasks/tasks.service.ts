import { Injectable, NotFoundException, BadRequestException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Task, TaskDocument } from './schemas/task.schema';
import { Project, ProjectDocument } from '../projects/schemas/project.schema';
import { Counter, CounterDocument } from '../projects/schemas/counter.schema';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { EventsGateway } from '../realtime/events.gateway';

@Injectable()
export class TasksService implements OnModuleInit {
  constructor(
    @InjectModel(Task.name)
    private readonly taskModel: Model<TaskDocument>,
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(Counter.name)
    private readonly counterModel: Model<CounterDocument>,
    private readonly notificationsService: NotificationsService,
    private readonly events: EventsGateway,
  ) {}

  async onModuleInit(): Promise<void> {
    const tasksWithoutKey = await this.taskModel.find({
      $or: [{ key: { $exists: false } }, { key: '' }, { key: null }],
    }).exec();

    if (tasksWithoutKey.length > 0) {
      for (const task of tasksWithoutKey) {
        try {
          const project = await this.projectModel.findById(task.projectId).exec();
          if (!project) continue;

          const counterName = `task_key_${task.projectId}`;
          const counter = await this.counterModel.findOneAndUpdate(
            { name: counterName },
            { $inc: { seq: 1 } },
            { new: true, upsert: true },
          );

          task.key = `${project.key}-${counter.seq}`;
          await task.save();
        } catch (err) {
          // Ignore database conflict/invalid ID errors during migration
        }
      }
    }
  }

  async create(createTaskDto: CreateTaskDto): Promise<Task> {
    const project = await this.projectModel.findById(createTaskDto.projectId).exec();
    if (!project) {
      throw new NotFoundException(`Project with ID "${createTaskDto.projectId}" not found`);
    }

    const counterName = `task_key_${createTaskDto.projectId}`;
    const counter = await this.counterModel.findOneAndUpdate(
      { name: counterName },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    );

    const key = `${project.key}-${counter.seq}`;

    const newTask = new this.taskModel({
      ...createTaskDto,
      key,
    });
    const saved = await newTask.save();
    const task = await this.findOne(saved.id);
    this.events.emitToProject(String(createTaskDto.projectId), 'task:changed', {
      action: 'created',
      taskId: saved.id,
      projectId: String(createTaskDto.projectId),
    });
    return task;
  }

  async findAll(
    projectId: string,
    storyId?: string,
    archived = false,
    sprintId?: string,
  ): Promise<Task[]> {
    const filter: Record<string, unknown> = {
      projectId,
      archived: archived ? true : { $ne: true },
    };
    if (storyId) filter.storyId = storyId;
    if (sprintId === 'null') {
      filter.sprintId = null;
    } else if (sprintId) {
      filter.sprintId = sprintId;
    }
    return this.taskModel
      .find(filter)
      .populate([
        { path: 'assigneeId', select: 'name email' },
        { path: 'subtasks.assigneeId', select: 'name email' },
        { path: 'dependencies', select: 'key title status priority dueDate' },
        { path: 'releaseId', select: 'name status' }
      ])
      .sort({ createdAt: 1 })
      .exec();
  }

  /** Cross-project, paginated search with optional filters (global Filters page). */
  async search(filters: {
    q?: string;
    status?: string;
    priority?: string;
    assigneeId?: string;
    projectId?: string;
    label?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: any[]; total: number; page: number; limit: number; totalPages: number }> {
    const query: Record<string, unknown> = { archived: { $ne: true } };
    if (filters.q) query.title = { $regex: filters.q.trim(), $options: 'i' };
    if (filters.status) query.status = filters.status;
    if (filters.priority) query.priority = filters.priority;
    if (filters.assigneeId) query.assigneeId = filters.assigneeId;
    if (filters.projectId) query.projectId = filters.projectId;
    if (filters.label) query.labels = filters.label;

    const limit = Math.min(Math.max(Number(filters.limit) || 10, 1), 100);
    const page = Math.max(Number(filters.page) || 1, 1);

    const [total, rows] = await Promise.all([
      this.taskModel.countDocuments(query),
      this.taskModel
        .find(query)
        .populate({ path: 'assigneeId', select: 'name email' })
        .populate({ path: 'projectId', select: 'key name' })
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
    ]);

    const items = rows.map((t: any) => ({
      id: t._id.toString(),
      key: t.key,
      title: t.title,
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate ?? null,
      labels: t.labels ?? [],
      projectId: t.projectId?._id ? t.projectId._id.toString() : String(t.projectId ?? ''),
      projectKey: t.projectId?.key ?? '',
      projectName: t.projectId?.name ?? '',
      assigneeName: t.assigneeId?.name ?? null,
      updatedAt: t.updatedAt ?? null,
    }));

    return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
  }

  async findOne(id: string): Promise<Task> {
    const task = await this.taskModel
      .findById(id)
      .populate([
        { path: 'assigneeId', select: 'name email' },
        { path: 'subtasks.assigneeId', select: 'name email' },
        { path: 'dependencies', select: 'key title status priority dueDate' },
        { path: 'releaseId', select: 'name status' }
      ])
      .exec();
    if (!task) {
      throw new NotFoundException(`Task with ID "${id}" not found`);
    }
    return task;
  }

  async update(id: string, updateTaskDto: UpdateTaskDto): Promise<Task> {
    const original = await this.taskModel.findById(id).exec();
    if (!original) {
      throw new NotFoundException(`Task with ID "${id}" not found`);
    }

    if (updateTaskDto.dependencies) {
      const isCircular = await this.checkCircularDependency(id, updateTaskDto.dependencies);
      if (isCircular) {
        throw new BadRequestException('Circular dependency detected between tasks');
      }
    }

    const updated = await this.taskModel
      .findByIdAndUpdate(id, updateTaskDto, { new: true })
      .populate([
        { path: 'assigneeId', select: 'name email' },
        { path: 'subtasks.assigneeId', select: 'name email' },
        { path: 'dependencies', select: 'key title status priority dueDate' },
        { path: 'releaseId', select: 'name status' }
      ])
      .exec();
    if (!updated) {
      throw new NotFoundException(`Task with ID "${id}" not found`);
    }

    // Trigger Notification for Assignee Changes
    try {
      if (
        updateTaskDto.assigneeId !== undefined &&
        String(original.assigneeId) !== String(updateTaskDto.assigneeId) &&
        updateTaskDto.assigneeId !== null
      ) {
        await this.notificationsService.notify(updateTaskDto.assigneeId, 'taskAssigned', {
          title: 'Task Assigned',
          emailSubject: `You were assigned to ${updated.key || 'a task'}`,
          message: `You have been assigned to task ${updated.key || ''}: "${updated.title}"`,
          type: 'ASSIGNMENT',
          link: `/projects/${updated.projectId}?task=${updated.id}`,
        });
      }
    } catch (err) {
      // Prevent failure in notification triggers from breaking task updates
    }

    // Trigger Notification for Comment mentions & replies mentions
    try {
      if (updateTaskDto.comments && Array.isArray(updateTaskDto.comments)) {
        const originalComments = original.comments || [];
        const updatedComments = updateTaskDto.comments;

        // 1. Check for newly added top-level comment
        if (updatedComments.length > originalComments.length) {
          const newComment = updatedComments[updatedComments.length - 1];
          if (newComment && newComment.text && newComment.userId) {
            await this.notificationsService.notifyMentions(
              updated,
              newComment.text,
              newComment.userId,
              newComment.userName || 'Someone',
            );
            // Also notify the task assignee about activity on their task.
            const assignee = String((original as any).assigneeId ?? '');
            if (assignee && assignee !== String(newComment.userId)) {
              await this.notificationsService.notify(assignee, 'commentMention', {
                title: 'New comment on your task',
                emailSubject: `New comment on ${updated.key || 'your task'}`,
                message: `${newComment.userName || 'Someone'} commented on task ${updated.key || ''}: "${updated.title}"`,
                type: 'MENTION',
                link: `/projects/${updated.projectId}?task=${updated.id}`,
              });
            }
          }
        } else {
          // 2. Check if a reply was added to any existing comments
          for (let i = 0; i < updatedComments.length; i++) {
            const orig = originalComments[i];
            const upd = updatedComments[i];
            if (orig && upd && upd.replies && orig.replies && upd.replies.length > orig.replies.length) {
              const newReply = upd.replies[upd.replies.length - 1];
              if (newReply && newReply.text && newReply.userId) {
                await this.notificationsService.notifyMentions(
                  updated,
                  newReply.text,
                  newReply.userId,
                  newReply.userName || 'Someone',
                );
              }
            }
          }
        }
      }
    } catch (err) {
      // Prevent comment parsing failures from blocking task updates
    }

    this.events.emitToProject(String(updated.projectId), 'task:changed', {
      action: 'updated',
      taskId: updated.id,
      projectId: String(updated.projectId),
    });

    return updated;
  }

  async remove(id: string): Promise<{ id: string; deleted: true }> {
    const deleted = await this.taskModel.findByIdAndDelete(id).exec();
    if (!deleted) {
      throw new NotFoundException(`Task with ID "${id}" not found`);
    }
    this.events.emitToProject(String(deleted.projectId), 'task:changed', {
      action: 'deleted',
      taskId: id,
      projectId: String(deleted.projectId),
    });
    return { id, deleted: true };
  }

  private async checkCircularDependency(taskId: string, newDependencies: string[]): Promise<boolean> {
    if (!newDependencies || newDependencies.length === 0) return false;

    const visited = new Set<string>();
    const queue = [...newDependencies];

    while (queue.length > 0) {
      const currentId = queue.shift();
      if (!currentId) continue;
      if (currentId === taskId) {
        return true;
      }

      if (!visited.has(currentId)) {
        visited.add(currentId);
        const currentTask = await this.taskModel.findById(currentId).select('dependencies').exec();
        if (currentTask && currentTask.dependencies) {
          for (const depId of currentTask.dependencies) {
            queue.push(String(depId));
          }
        }
      }
    }
    return false;
  }
}
