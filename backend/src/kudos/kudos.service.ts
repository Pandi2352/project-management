import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Kudos, KudosDocument } from './schemas/kudos.schema';
import { CreateKudosDto } from './dto/create-kudos.dto';
import { QueryKudosDto } from './dto/query-kudos.dto';
import { NotificationsService } from '../notifications/notifications.service';

interface KudosUser {
  userId: string;
  name: string;
  email: string;
}

@Injectable()
export class KudosService {
  constructor(
    @InjectModel(Kudos.name) private readonly kudosModel: Model<KudosDocument>,
    private readonly notifications: NotificationsService,
  ) {}

  async create(dto: CreateKudosDto, sender: KudosUser): Promise<KudosDocument> {
    const kudos = await this.kudosModel.create({
      sender,
      recipient: { userId: dto.recipientId, name: dto.recipientName, email: dto.recipientEmail },
      message: dto.message,
      gif: dto.gif,
      emoji: dto.emoji,
      tags: dto.tags || [],
    });

    // Kudos are always delivered in-app (a positive, low-volume signal).
    if (dto.recipientId && dto.recipientId !== sender.userId) {
      try {
        await this.notifications.create({
          userId: dto.recipientId,
          title: '🎉 You received Kudos!',
          message: `${sender.name} gave you kudos: "${dto.message}"`,
          type: 'SYSTEM',
          link: '/kudos',
        });
      } catch {
        // best-effort
      }
    }

    return kudos;
  }

  async findAll(query: QueryKudosDto): Promise<KudosDocument[]> {
    const filter: Record<string, unknown> = {};
    if (query.recipientId) filter['recipient.userId'] = query.recipientId;
    if (query.senderId) filter['sender.userId'] = query.senderId;
    return this.kudosModel.find(filter).sort({ createdAt: -1 }).exec();
  }

  async findOne(id: string): Promise<KudosDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Kudos not found');
    const kudos = await this.kudosModel.findById(id).exec();
    if (!kudos) throw new NotFoundException('Kudos not found');
    return kudos;
  }

  async remove(id: string, userId: string): Promise<{ deleted: boolean }> {
    const kudos = await this.findOne(id);
    if (kudos.sender.userId !== userId) {
      throw new NotFoundException('You can only delete your own kudos');
    }
    await kudos.deleteOne();
    return { deleted: true };
  }

  async toggleLike(id: string, userId: string): Promise<KudosDocument> {
    const kudos = await this.findOne(id);
    const likes = kudos.likes ?? [];
    const idx = likes.indexOf(userId);
    if (idx === -1) {
      likes.push(userId);
    } else {
      likes.splice(idx, 1);
    }
    kudos.likes = likes;
    kudos.markModified('likes');
    return kudos.save();
  }
}
