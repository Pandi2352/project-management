import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Role, RoleDocument } from './schemas/role.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { ALL_PERMISSION_KEYS, PERMISSIONS } from '../auth/permissions';

@Injectable()
export class RolesService {
  constructor(
    @InjectModel(Role.name) private readonly roleModel: Model<RoleDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  findAll(): Promise<RoleDocument[]> {
    return this.roleModel.find().sort({ name: 1 }).exec();
  }

  findByKey(key: string): Promise<RoleDocument | null> {
    return this.roleModel.findOne({ key: key.toUpperCase() }).exec();
  }

  async getPermissions(key: string): Promise<string[]> {
    const role = await this.findByKey(key);
    return role?.permissions ?? [];
  }

  async findById(id: string): Promise<RoleDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Role not found');
    const role = await this.roleModel.findById(id).exec();
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  async create(dto: CreateRoleDto): Promise<RoleDocument> {
    const key = dto.key.toUpperCase();
    const exists = await this.roleModel.findOne({ key });
    if (exists) throw new ConflictException(`Role "${key}" already exists`);

    this.assertValidPermissions(dto.permissions);

    return this.roleModel.create({
      key,
      name: dto.name,
      description: dto.description ?? '',
      permissions: dto.permissions ?? [],
      isSystem: false,
    });
  }

  async update(id: string, dto: UpdateRoleDto): Promise<RoleDocument> {
    const role = await this.findById(id);
    if (role.isSystem) {
      throw new BadRequestException('System roles cannot be edited');
    }
    this.assertValidPermissions(dto.permissions);

    if (dto.name !== undefined) role.name = dto.name;
    if (dto.description !== undefined) role.description = dto.description;
    if (dto.permissions !== undefined) role.permissions = dto.permissions;

    await role.save();
    return role;
  }

  async remove(id: string): Promise<{ id: string; deleted: true }> {
    const role = await this.findById(id);
    if (role.isSystem) {
      throw new BadRequestException('System roles cannot be deleted');
    }
    const inUse = await this.userModel.countDocuments({ role: role.key });
    if (inUse > 0) {
      throw new ConflictException(
        `Role is assigned to ${inUse} user(s); reassign them first`,
      );
    }
    await this.roleModel.findByIdAndDelete(id).exec();
    return { id, deleted: true };
  }

  /** Permissions on a role must be known keys (or the `*` wildcard). */
  private assertValidPermissions(permissions?: string[]): void {
    if (!permissions) return;
    const allowed = new Set<string>([PERMISSIONS.ALL, ...ALL_PERMISSION_KEYS]);
    const unknown = permissions.filter((p) => !allowed.has(p));
    if (unknown.length > 0) {
      throw new BadRequestException(
        `Unknown permission(s): ${unknown.join(', ')}`,
      );
    }
  }
}
