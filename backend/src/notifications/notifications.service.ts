import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Notification, NotificationDocument } from './schemas/notification.schema';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { User, UserDocument } from '../users/schemas/user.schema';
import { EventsGateway } from '../realtime/events.gateway';
import { MailService } from '../mail/mail.service';

/** Preference event keys — must match User.notificationPreferences + the UI. */
export type NotificationEvent =
  | 'projectCreated'
  | 'projectUpdated'
  | 'taskAssigned'
  | 'commentMention'
  | 'deadlineReminder'
  | 'teamInvite';

interface NotifyPayload {
  title: string;
  message: string;
  type?: 'MENTION' | 'ASSIGNMENT' | 'DUE_DATE' | 'SYSTEM';
  link?: string;
  emailSubject?: string;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name) private readonly notificationModel: Model<NotificationDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly events: EventsGateway,
    private readonly mail: MailService,
  ) {}

  async create(dto: CreateNotificationDto): Promise<NotificationDocument> {
    const notification = await this.notificationModel.create({
      userId: dto.userId,
      title: dto.title,
      message: dto.message,
      type: dto.type || 'SYSTEM',
      read: false,
      link: dto.link || '',
    });

    // Push the new notification to the recipient in real time.
    this.events.emitToUser(
      String(dto.userId),
      'notification:new',
      notification.toJSON(),
    );

    return notification;
  }

  /**
   * Preference-aware dispatch (Jira-style). Looks up the recipient's
   * notificationPreferences for `event` and: creates an in-app notification
   * (+ live socket push) when `inApp` is on, and sends an email when `email`
   * is on. Never throws — notification failures must not break the action.
   */
  async notify(
    userId: string | null | undefined,
    event: NotificationEvent,
    payload: NotifyPayload,
  ): Promise<void> {
    if (!userId) return;
    try {
      const user = await this.userModel
        .findById(userId)
        .select('email name notificationPreferences')
        .lean<{ email?: string; notificationPreferences?: Record<string, { email: boolean; push: boolean; inApp: boolean }> }>()
        .exec();
      if (!user) return;

      const prefs = user.notificationPreferences?.[event];
      const wantInApp = prefs ? prefs.inApp : true; // default: in-app on
      const wantEmail = prefs ? prefs.email : false;

      if (wantInApp) {
        await this.create({
          userId: String(userId),
          title: payload.title,
          message: payload.message,
          type: payload.type || 'SYSTEM',
          link: payload.link || '',
        });
      }

      if (wantEmail && user.email) {
        await this.mail.sendNotification(
          user.email,
          payload.emailSubject || payload.title,
          payload.message,
          payload.link,
        );
      }
    } catch {
      // swallow — notifications are best-effort
    }
  }

  async findAllForUser(userId: string): Promise<NotificationDocument[]> {
    return this.notificationModel.find({ userId }).sort({ createdAt: -1 }).exec();
  }

  async markAsRead(id: string, userId: string): Promise<NotificationDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Notification not found');
    const notification = await this.notificationModel.findById(id).exec();
    if (!notification || notification.userId.toString() !== userId) {
      throw new NotFoundException('Notification not found');
    }
    notification.read = true;
    return notification.save();
  }

  async markAllAsRead(userId: string): Promise<{ success: boolean }> {
    await this.notificationModel.updateMany({ userId, read: false }, { read: true }).exec();
    return { success: true };
  }

  async remove(id: string, userId: string): Promise<{ deleted: boolean }> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Notification not found');
    const notification = await this.notificationModel.findById(id).exec();
    if (!notification || notification.userId.toString() !== userId) {
      throw new NotFoundException('Notification not found');
    }
    await notification.deleteOne();
    return { deleted: true };
  }

  // Parses text for @name mentions and creates notification records
  async notifyMentions(task: any, text: string, commenterId: string, commenterName: string) {
    if (!text) return;
    const users = await this.userModel.find({ status: 'ACTIVE' }).exec();
    for (const u of users) {
      // Don't notify the commenter themselves
      if (u.id.toString() === commenterId.toString()) continue;

      const mentionTag = `@${u.name}`;
      if (text.toLowerCase().includes(mentionTag.toLowerCase())) {
        await this.notify(u.id, 'commentMention', {
          title: 'New Mention',
          emailSubject: `${commenterName} mentioned you`,
          message: `${commenterName} mentioned you in task ${task.key || ''}: "${text.substring(0, 50)}${text.length > 50 ? '...' : ''}"`,
          type: 'MENTION',
          link: `/projects/${task.projectId}?task=${task.id}`,
        });
      }
    }
  }
}
