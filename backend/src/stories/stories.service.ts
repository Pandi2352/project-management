import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Story, StoryDocument } from './schemas/story.schema';
import { CreateStoryDto } from './dto/create-story.dto';
import { UpdateStoryDto } from './dto/update-story.dto';
import { QueryStoryDto } from './dto/query-story.dto';

@Injectable()
export class StoriesService {
  constructor(
    @InjectModel(Story.name) private readonly storyModel: Model<StoryDocument>,
  ) {}

  create(dto: CreateStoryDto): Promise<StoryDocument> {
    return this.storyModel.create(dto);
  }

  findAll(query: QueryStoryDto): Promise<StoryDocument[]> {
    const filter: Record<string, unknown> = {};
    if (query.projectId) filter.projectId = query.projectId;
    if (query.epicId) filter.epicId = query.epicId;
    // sprintId=backlog (or backlog=true) → stories not in any sprint
    if (query.sprintId === 'backlog' || query.backlog === 'true') {
      filter.sprintId = null;
    } else if (query.sprintId) {
      filter.sprintId = query.sprintId;
    }
    return this.storyModel.find(filter).sort({ createdAt: -1 }).exec();
  }

  private async byId(id: string): Promise<StoryDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Story not found');
    const story = await this.storyModel.findById(id).exec();
    if (!story) throw new NotFoundException('Story not found');
    return story;
  }

  async update(id: string, dto: UpdateStoryDto): Promise<StoryDocument> {
    const story = await this.byId(id);
    // Allow explicit null to clear epic/sprint/assignee.
    Object.assign(story, dto);
    return story.save();
  }

  async remove(id: string): Promise<{ id: string; deleted: true }> {
    const story = await this.byId(id);
    await story.deleteOne();
    return { id, deleted: true };
  }
}
