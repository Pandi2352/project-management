import { Body, Controller, Logger, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User, UserDocument } from '../users/schemas/user.schema';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { PERMISSIONS } from '../auth/permissions';

const ROLES = ['ADMIN', 'MANAGER', 'TEAM_LEAD', 'DEVELOPER', 'QA', 'VIEWER'];

@ApiTags('Seed')
@Controller('seed')
export class SeedController {
  private readonly logger = new Logger(SeedController.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  @Post('users')
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.USER_INVITE)
  @ApiOperation({ summary: 'Seed 20 test users (user1–user20, password Test@123)' })
  async seedUsers(
    @Body() body: { count?: number; password?: string },
  ) {
    const count = Math.min(body.count ?? 20, 50);
    const password = body.password ?? 'Test@123';
    const passwordHash = await bcrypt.hash(password, 10);

    const created: string[] = [];
    const skipped: string[] = [];

    for (let i = 1; i <= count; i++) {
      const email = `user${i}@gmail.com`;
      const exists = await this.userModel.findOne({ email });
      if (exists) {
        skipped.push(email);
        continue;
      }

      await this.userModel.create({
        name: `User ${i}`,
        email,
        passwordHash,
        role: ROLES[(i - 1) % ROLES.length],
        status: 'ACTIVE',
      });
      created.push(email);
    }

    this.logger.log(`Seed users: created ${created.length}, skipped ${skipped.length}`);

    return {
      created,
      skipped,
      totalCreated: created.length,
      totalSkipped: skipped.length,
    };
  }
}
