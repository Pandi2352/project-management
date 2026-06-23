import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User, UserDocument, UserStatus } from './schemas/user.schema';
import { Role, RoleDocument } from '../roles/schemas/role.schema';
import { QueryUserDto } from './dto/query-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

export interface PaginatedUsers {
  items: UserDocument[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UserStats {
  total: number;
  active: number;
  invited: number;
  disabled: number;
  byRole: { role: string; count: number }[];
}

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Role.name) private readonly roleModel: Model<RoleDocument>,
  ) {}

  // --- auth / invite helpers ----------------------------------------------

  findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.toLowerCase() })
      .select('+passwordHash')
      .exec();
  }

  findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase() }).exec();
  }

  findByIdWithPassword(id: string): Promise<UserDocument | null> {
    if (!Types.ObjectId.isValid(id)) return Promise.resolve(null);
    return this.userModel.findById(id).select('+passwordHash').exec();
  }

  create(data: {
    name: string;
    email: string;
    passwordHash: string;
    role: string;
    status?: UserStatus;
  }): Promise<UserDocument> {
    return this.userModel.create({
      ...data,
      email: data.email.toLowerCase(),
      status: data.status ?? 'ACTIVE',
    });
  }

  findActiveById(id: string): Promise<UserDocument | null> {
    if (!Types.ObjectId.isValid(id)) return Promise.resolve(null);
    return this.userModel.findOne({ _id: id, status: 'ACTIVE' }).exec();
  }

  async touchLastLogin(id: string): Promise<void> {
    await this.userModel.updateOne({ _id: id }, { lastLoginAt: new Date() });
  }

  // --- password reset ------------------------------------------------------

  async setResetToken(
    id: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    await this.userModel.updateOne(
      { _id: id },
      { resetTokenHash: tokenHash, resetTokenExpiresAt: expiresAt },
    );
  }

  findByResetTokenHash(tokenHash: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ resetTokenHash: tokenHash })
      .select('+resetTokenHash +resetTokenExpiresAt')
      .exec();
  }

  /** Set a new password hash and clear any pending reset token. */
  async setPassword(id: string, passwordHash: string): Promise<void> {
    await this.userModel.updateOne(
      { _id: id },
      {
        passwordHash,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
      },
    );
  }

  // --- management ----------------------------------------------------------

  async findAll(query: QueryUserDto): Promise<PaginatedUsers> {
    const page = query.page && query.page > 0 ? query.page : 1;
    const limit = query.limit && query.limit > 0 ? query.limit : 10;

    const filter: Record<string, unknown> = {};
    if (query.status) filter.status = query.status;
    if (query.role) filter.role = query.role.toUpperCase();
    if (query.search?.trim()) {
      const regex = new RegExp(this.escapeRegex(query.search.trim()), 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const [items, total] = await Promise.all([
      this.userModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.userModel.countDocuments(filter),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async getStats(): Promise<UserStats> {
    const [total, active, invited, disabled, byRoleAgg] = await Promise.all([
      this.userModel.countDocuments({}),
      this.userModel.countDocuments({ status: 'ACTIVE' }),
      this.userModel.countDocuments({ status: 'INVITED' }),
      this.userModel.countDocuments({ status: 'DISABLED' }),
      this.userModel.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$role', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    return {
      total,
      active,
      invited,
      disabled,
      byRole: byRoleAgg.map((r) => ({ role: r._id, count: r.count })),
    };
  }

  async findById(id: string): Promise<UserDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('User not found');
    const user = await this.userModel.findById(id).exec();
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async update(id: string, dto: UpdateUserDto): Promise<UserDocument> {
    const user = await this.findById(id);

    if (dto.role !== undefined) {
      const roleKey = dto.role.toUpperCase();
      const role = await this.roleModel.findOne({ key: roleKey });
      if (!role) throw new BadRequestException(`Unknown role "${dto.role}"`);
      user.role = roleKey;
    }
    if (dto.name !== undefined) user.name = dto.name.trim();
    if (dto.avatarUrl !== undefined) user.avatarUrl = dto.avatarUrl;

    await user.save();
    return user;
  }

  async setStatus(
    id: string,
    status: 'ACTIVE' | 'DISABLED',
    currentUserId: string,
  ): Promise<UserDocument> {
    const user = await this.findById(id);

    if (status === 'DISABLED') {
      if (user.id === currentUserId) {
        throw new BadRequestException('You cannot disable your own account');
      }
      await this.assertNotLastSuperAdmin(user);
    }

    user.status = status;
    await user.save();
    return user;
  }

  async remove(
    id: string,
    currentUserId: string,
  ): Promise<{ id: string; deleted: true }> {
    const user = await this.findById(id);

    if (user.id === currentUserId) {
      throw new BadRequestException('You cannot delete your own account');
    }
    await this.assertNotLastSuperAdmin(user);

    await this.userModel.findByIdAndDelete(id).exec();
    return { id, deleted: true };
  }

  // --- profile (current user, no special permission) -----------------------

  async updateProfile(
    id: string,
    dto: {
      name?: string;
      avatarUrl?: string;
      preferences?: { theme?: string; font?: string };
      notificationPreferences?: Record<string, { email: boolean; push: boolean; inApp: boolean }>;
    },
  ): Promise<UserDocument> {
    const user = await this.findById(id);
    if (dto.name !== undefined) user.name = dto.name.trim();
    if (dto.avatarUrl !== undefined) user.avatarUrl = dto.avatarUrl;
    if (dto.preferences !== undefined) {
      user.preferences = { ...user.preferences, ...dto.preferences } as { theme: string; font: string };
    }
    if (dto.notificationPreferences !== undefined) {
      user.notificationPreferences = {
        ...user.notificationPreferences,
        ...dto.notificationPreferences,
      };
    }
    await user.save();
    return user;
  }

  async changePassword(
    id: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<{ success: true }> {
    const user = await this.findByIdWithPassword(id);
    if (!user) throw new NotFoundException('User not found');

    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.setPassword(id, passwordHash);
    return { success: true };
  }

  // --- helpers -------------------------------------------------------------

  /** Block disabling/deleting the only remaining active Super Admin. */
  private async assertNotLastSuperAdmin(user: UserDocument): Promise<void> {
    if (user.role !== 'SUPER_ADMIN') return;
    const activeSupers = await this.userModel.countDocuments({
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
    });
    if (activeSupers <= 1) {
      throw new BadRequestException(
        'Cannot disable or delete the last active Super Admin',
      );
    }
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
