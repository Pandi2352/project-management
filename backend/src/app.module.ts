import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import databaseConfig from './config/database.config';
import jwtConfig from './config/jwt.config';
import { HealthModule } from './health/health.module';
import { ProjectsModule } from './projects/projects.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { AuthModule } from './auth/auth.module';
import { InvitationsModule } from './invitations/invitations.module';
import { SeedModule } from './seed/seed.module';
import { ContactsModule } from './contacts/contacts.module';
import { TasksModule } from './tasks/tasks.module';
import { BugsModule } from './bugs/bugs.module';
import { SprintsModule } from './sprints/sprints.module';
import { EpicsModule } from './epics/epics.module';
import { StoriesModule } from './stories/stories.module';
import { SettingsModule } from './settings/settings.module';
import { TeamsModule } from './teams/teams.module';
import { TechTalkModule } from './tech-talk/tech-talk.module';
import { AiModule } from './ai/ai.module';
import { KudosModule } from './kudos/kudos.module';
import { NotificationsModule } from './notifications/notifications.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { RealtimeModule } from './realtime/realtime.module';
import { SavedFiltersModule } from './saved-filters/saved-filters.module';
import { ReleasesModule } from './releases/releases.module';

@Module({
  imports: [
    // Load config environment variables
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, jwtConfig],
    }),
    // Asynchronously connect to MongoDB via Mongoose
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('database.uri'),
      }),
      inject: [ConfigService],
    }),
    HealthModule,
    ProjectsModule,
    UsersModule,
    RolesModule,
    AuthModule,
    InvitationsModule,
    SeedModule,
    ContactsModule,
    TasksModule,
    BugsModule,
    SprintsModule,
    EpicsModule,
    StoriesModule,
    SettingsModule,
    TeamsModule,
    TechTalkModule,
    AiModule,
    KudosModule,
    NotificationsModule,
    DashboardModule,
    RealtimeModule,
    SavedFiltersModule,
    ReleasesModule,
  ],
})
export class AppModule {}

