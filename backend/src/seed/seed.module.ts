import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SeedService } from './seed.service';
import { SeedController } from './seed.controller';
import { UsersModule } from '../users/users.module';
import { RolesModule } from '../roles/roles.module';
import { ProjectsModule } from '../projects/projects.module';
import { TasksModule } from '../tasks/tasks.module';
import { BugsModule } from '../bugs/bugs.module';
import { Contact, ContactSchema } from '../contacts/schemas/contact.schema';
import { Team, TeamSchema } from '../teams/schemas/team.schema';

@Module({
  imports: [
    UsersModule,
    RolesModule,
    ProjectsModule,
    TasksModule,
    BugsModule,
    MongooseModule.forFeature([
      { name: Contact.name, schema: ContactSchema },
      { name: Team.name, schema: TeamSchema },
    ]),
  ],
  controllers: [SeedController],
  providers: [SeedService],
})
export class SeedModule {}


