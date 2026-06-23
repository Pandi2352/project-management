import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Epic, EpicDocument } from './schemas/epic.schema';
import { CreateEpicDto } from './dto/create-epic.dto';
import { UpdateEpicDto } from './dto/update-epic.dto';

@Injectable()
export class EpicsService {
  constructor(
    @InjectModel(Epic.name) private readonly epicModel: Model<EpicDocument>,
  ) {}

  create(dto: CreateEpicDto): Promise<EpicDocument> {
    return this.epicModel.create(dto);
  }

  findAll(projectId: string): Promise<EpicDocument[]> {
    if (!projectId) return Promise.resolve([]);
    return this.epicModel.find({ projectId }).sort({ createdAt: -1 }).exec();
  }

  private async byId(id: string): Promise<EpicDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Epic not found');
    const epic = await this.epicModel.findById(id).exec();
    if (!epic) throw new NotFoundException('Epic not found');
    return epic;
  }

  async update(id: string, dto: UpdateEpicDto): Promise<EpicDocument> {
    const epic = await this.byId(id);
    Object.assign(epic, dto);
    return epic.save();
  }

  async remove(id: string): Promise<{ id: string; deleted: true }> {
    const epic = await this.byId(id);
    await epic.deleteOne();
    return { id, deleted: true };
  }
}
