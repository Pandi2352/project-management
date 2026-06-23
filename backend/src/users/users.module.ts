import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { ProfileController } from './profile.controller';
import { User, UserSchema } from './schemas/user.schema';
import { Role, RoleSchema } from '../roles/schemas/role.schema';

@Module({
  imports: [
    // Register Role here too (not RolesModule) so role validation in
    // UsersService doesn't create a Users <-> Roles circular dependency.
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Role.name, schema: RoleSchema },
    ]),
  ],
  controllers: [UsersController, ProfileController],
  providers: [UsersService],
  exports: [UsersService, MongooseModule],
})
export class UsersModule {}
