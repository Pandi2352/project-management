import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Workspace, WorkspaceDocument } from './schemas/workspace.schema';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(
    @InjectModel(Workspace.name)
    private readonly workspaceModel: Model<WorkspaceDocument>,
  ) {}

  async getWorkspace(): Promise<Workspace> {
    let ws = await this.workspaceModel.findOne().exec();
    if (!ws) {
      ws = await this.workspaceModel.create({});
      this.logger.log('Created default workspace settings');
    }
    return ws;
  }

  async updateWorkspace(dto: UpdateWorkspaceDto): Promise<Workspace> {
    let ws = await this.workspaceModel.findOne().exec();
    if (!ws) {
      ws = await this.workspaceModel.create(dto);
    } else {
      Object.assign(ws, dto);
      await ws.save();
    }
    return ws;
  }
}
