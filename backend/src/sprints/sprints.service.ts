import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Sprint, SprintDocument } from './schemas/sprint.schema';
import { CreateSprintDto } from './dto/create-sprint.dto';
import { UpdateSprintDto } from './dto/update-sprint.dto';

@Injectable()
export class SprintsService {
  constructor(
    @InjectModel(Sprint.name) private readonly sprintModel: Model<SprintDocument>,
  ) {}

  create(dto: CreateSprintDto): Promise<SprintDocument> {
    return this.sprintModel.create(dto);
  }

  findAll(projectId: string): Promise<SprintDocument[]> {
    if (!projectId) return Promise.resolve([]);
    return this.sprintModel.find({ projectId }).sort({ createdAt: -1 }).exec();
  }

  private async byId(id: string): Promise<SprintDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Sprint not found');
    const sprint = await this.sprintModel.findById(id).exec();
    if (!sprint) throw new NotFoundException('Sprint not found');
    return sprint;
  }

  async update(id: string, dto: UpdateSprintDto): Promise<SprintDocument> {
    const sprint = await this.byId(id);
    Object.assign(sprint, dto);
    return sprint.save();
  }

  /** Start a sprint. Only one sprint per project may be ACTIVE at a time. */
  async start(id: string): Promise<SprintDocument> {
    const sprint = await this.byId(id);
    if (sprint.status === 'COMPLETED') {
      throw new BadRequestException('A completed sprint cannot be restarted');
    }
    const active = await this.sprintModel.findOne({
      projectId: sprint.projectId,
      status: 'ACTIVE',
      _id: { $ne: sprint._id },
    });
    if (active) {
      throw new BadRequestException(
        'Another sprint is already active in this project',
      );
    }
    sprint.status = 'ACTIVE';
    if (!sprint.startDate) sprint.startDate = new Date();
    return sprint.save();
  }

  async complete(id: string): Promise<SprintDocument> {
    const sprint = await this.byId(id);
    sprint.status = 'COMPLETED';
    if (!sprint.endDate) sprint.endDate = new Date();
    return sprint.save();
  }

  async remove(id: string): Promise<{ id: string; deleted: true }> {
    const sprint = await this.byId(id);
    await sprint.deleteOne();
    return { id, deleted: true };
  }
}
