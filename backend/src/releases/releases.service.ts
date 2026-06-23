import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Release, ReleaseDocument } from './schemas/release.schema';
import { CreateReleaseDto } from './dto/create-release.dto';
import { UpdateReleaseDto } from './dto/update-release.dto';

@Injectable()
export class ReleasesService {
  constructor(
    @InjectModel(Release.name)
    private readonly releaseModel: Model<ReleaseDocument>,
  ) {}

  async create(dto: CreateReleaseDto): Promise<ReleaseDocument> {
    return this.releaseModel.create(dto);
  }

  async findAll(projectId: string): Promise<ReleaseDocument[]> {
    if (!projectId) return [];
    return this.releaseModel.find({ projectId }).sort({ releaseDate: 1, name: 1 }).exec();
  }

  private async byId(id: string): Promise<ReleaseDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Release version not found');
    const release = await this.releaseModel.findById(id).exec();
    if (!release) throw new NotFoundException('Release version not found');
    return release;
  }

  async findOne(id: string): Promise<ReleaseDocument> {
    return this.byId(id);
  }

  async update(id: string, dto: UpdateReleaseDto): Promise<ReleaseDocument> {
    const release = await this.byId(id);
    Object.assign(release, dto);
    return release.save();
  }

  async remove(id: string): Promise<{ id: string; deleted: true }> {
    const release = await this.byId(id);
    await release.deleteOne();
    return { id, deleted: true };
  }
}
