import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SavedFilter, SavedFilterDocument } from './schemas/saved-filter.schema';
import { CreateSavedFilterDto } from './dto/create-saved-filter.dto';

@Injectable()
export class SavedFiltersService {
  constructor(
    @InjectModel(SavedFilter.name)
    private readonly model: Model<SavedFilterDocument>,
  ) {}

  findAllForUser(userId: string): Promise<SavedFilterDocument[]> {
    return this.model.find({ userId }).sort({ createdAt: -1 }).exec();
  }

  create(userId: string, dto: CreateSavedFilterDto): Promise<SavedFilterDocument> {
    return this.model.create({
      userId,
      name: dto.name,
      type: dto.type,
      criteria: dto.criteria ?? {},
    });
  }

  async remove(id: string, userId: string): Promise<{ deleted: boolean }> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Filter not found');
    const filter = await this.model.findById(id).exec();
    if (!filter || filter.userId.toString() !== userId) {
      throw new NotFoundException('Filter not found');
    }
    await filter.deleteOne();
    return { deleted: true };
  }
}
