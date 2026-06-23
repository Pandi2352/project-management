import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TechTalk, TechTalkDocument } from './schemas/tech-talk.schema';
import { CreateTechTalkDto } from './dto/create-tech-talk.dto';
import { UpdateTechTalkDto } from './dto/update-tech-talk.dto';
import { QueryTechTalkDto } from './dto/query-tech-talk.dto';

@Injectable()
export class TechTalkService {
  constructor(
    @InjectModel(TechTalk.name) private readonly techTalkModel: Model<TechTalkDocument>,
  ) {}

  async create(dto: CreateTechTalkDto, author: { userId: string; name: string; email: string }): Promise<TechTalkDocument> {
    return this.techTalkModel.create({
      ...dto,
      author,
      tags: dto.tags || [],
      status: dto.status || 'published',
    });
  }

  async publish(id: string, userId: string): Promise<TechTalkDocument> {
    const post = await this.findOne(id);
    if (post.author.userId !== userId) {
      throw new NotFoundException('You can only publish your own posts');
    }
    post.status = 'published';
    await post.save();
    return post;
  }

  async findAll(query: QueryTechTalkDto): Promise<TechTalkDocument[]> {
    const filter: Record<string, unknown> = {};
    if (query.search) {
      filter.$or = [
        { title: { $regex: query.search, $options: 'i' } },
        { content: { $regex: query.search, $options: 'i' } },
      ];
    }
    if (query.tag) {
      filter.tags = { $in: [query.tag] };
    }
    return this.techTalkModel.find(filter).sort({ createdAt: -1 }).exec();
  }

  async findOne(id: string): Promise<TechTalkDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Post not found');
    const post = await this.techTalkModel.findById(id).exec();
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  async update(id: string, dto: UpdateTechTalkDto, userId: string): Promise<TechTalkDocument> {
    const post = await this.findOne(id);
    if (post.author.userId !== userId) {
      throw new NotFoundException('You can only edit your own posts');
    }
    if (dto.title !== undefined) post.title = dto.title;
    if (dto.content !== undefined) post.content = dto.content;
    if (dto.tags !== undefined) post.tags = dto.tags;
    if (dto.status !== undefined) post.status = dto.status;
    await post.save();
    return post;
  }

  async like(id: string, userId: string): Promise<TechTalkDocument> {
    const post = await this.findOne(id);
    if (!post.likes.includes(userId)) {
      post.likes.push(userId);
      post.likeCount = post.likes.length;
      await post.save();
    }
    return post;
  }

  async unlike(id: string, userId: string): Promise<TechTalkDocument> {
    const post = await this.findOne(id);
    const idx = post.likes.indexOf(userId);
    if (idx !== -1) {
      post.likes.splice(idx, 1);
      post.likeCount = post.likes.length;
      await post.save();
    }
    return post;
  }

  async remove(id: string, userId: string): Promise<{ deleted: boolean }> {
    const post = await this.findOne(id);
    if (post.author.userId !== userId) {
      throw new NotFoundException('You can only delete your own posts');
    }
    await post.deleteOne();
    return { deleted: true };
  }
}
