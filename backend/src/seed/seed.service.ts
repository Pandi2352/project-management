import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { Role, RoleDocument } from '../roles/schemas/role.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Contact, ContactDocument } from '../contacts/schemas/contact.schema';
import { Project, ProjectDocument } from '../projects/schemas/project.schema';
import { Task, TaskDocument } from '../tasks/schemas/task.schema';
import { Bug, BugDocument } from '../bugs/schemas/bug.schema';
import { Team, TeamDocument } from '../teams/schemas/team.schema';
import { SYSTEM_ROLES } from '../auth/permissions';

const SEED_CONTACTS = [
  {
    name: 'Alice Smith',
    email: 'alice.smith@acme.com',
    phone: '+1 (555) 019-2834',
    company: 'Acme Corporation',
    jobTitle: 'Account Manager',
    status: 'CUSTOMER',
    notes: 'Primary point of contact at Acme. Met at conference.',
  },
  {
    name: 'Bob Johnson',
    email: 'bob.johnson@starlight.io',
    phone: '+1 (555) 014-9988',
    company: 'Starlight Ventures',
    jobTitle: 'Investment Partner',
    status: 'LEAD',
    notes: 'Interested in project outsourcing. Follow up next week.',
  },
  {
    name: 'Charlie Brown',
    email: 'charlie@peanuts.org',
    phone: '+1 (555) 012-3456',
    company: 'Peanuts Media',
    jobTitle: 'Managing Editor',
    status: 'CONTACT',
    notes: 'General lead contact.',
  },
  {
    name: 'Diana Prince',
    email: 'diana@themiscera.co',
    phone: '+1 (555) 018-7744',
    company: 'Themiscera Galleries',
    jobTitle: 'Chief Curator',
    status: 'CUSTOMER',
    notes: 'Very active customer, manages multiple museum projects.',
  },
  {
    name: 'Evan Wright',
    email: 'evan.wright@vertex.com',
    phone: '+1 (555) 015-8822',
    company: 'Vertex Tech LLC',
    jobTitle: 'Director of Engineering',
    status: 'INACTIVE',
    notes: 'Previous customer. Moved to a different company.',
  },
];

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectModel(Role.name) private readonly roleModel: Model<RoleDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Contact.name) private readonly contactModel: Model<ContactDocument>,
    @InjectModel(Project.name) private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(Task.name) private readonly taskModel: Model<TaskDocument>,
    @InjectModel(Bug.name) private readonly bugModel: Model<BugDocument>,
    @InjectModel(Team.name) private readonly teamModel: Model<TeamDocument>,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.seedRoles();
    await this.seedAdmin();
    await this.seedUsersAndTeams();
    await this.seedContacts();
    await this.seedTasksAndBugs();
  }

  private async seedRoles(): Promise<void> {
    for (const role of SYSTEM_ROLES) {
      await this.roleModel.updateOne(
        { key: role.key },
        {
          $set: {
            name: role.name,
            description: role.description,
            permissions: role.permissions,
            isSystem: true,
          },
        },
        { upsert: true },
      );
    }
    this.logger.log(`Seeded ${SYSTEM_ROLES.length} system roles`);
  }

  private async seedAdmin(): Promise<void> {
    const email = (
      this.config.get<string>('SEED_ADMIN_EMAIL') ?? 'admin@sprintiq.com'
    ).toLowerCase();
    const password =
      this.config.get<string>('SEED_ADMIN_PASSWORD') ?? 'Admin@123';
    const name = this.config.get<string>('SEED_ADMIN_NAME') ?? 'Super Admin';

    const existing = await this.userModel.findOne({ email });
    if (existing) {
      this.logger.log(`Admin user already exists (${email})`);
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await this.userModel.create({
      name,
      email,
      passwordHash,
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
    });

    this.logger.warn(
      `Seeded SUPER_ADMIN -> email: ${email}  password: ${password}  (change after first login)`,
    );
  }

  private async seedContacts(): Promise<void> {
    const count = await this.contactModel.countDocuments();
    if (count > 0) {
      return;
    }
    // Fetch projects to dynamically link seeded contacts
    const projects = await this.projectModel.find().exec();
    const seededContactsWithProjects = SEED_CONTACTS.map((contact, index) => {
      const associatedProject = projects[index % projects.length];
      return {
        ...contact,
        projectId: associatedProject ? associatedProject._id : null,
      };
    });
    await this.contactModel.insertMany(seededContactsWithProjects);
    this.logger.log(`Seeded ${SEED_CONTACTS.length} mock contacts`);
  }

  private async seedTasksAndBugs(): Promise<void> {
    const taskCount = await this.taskModel.countDocuments();
    const bugCount = await this.bugModel.countDocuments();
    if (taskCount > 0 || bugCount > 0) {
      return;
    }

    const projects = await this.projectModel.find().exec();
    if (projects.length === 0) return;

    const adminUser = await this.userModel.findOne({ email: 'admin@sprintiq.com' });
    const assigneeId = adminUser ? adminUser.id : null;

    const seededTasks: any[] = [];
    const seededBugs: any[] = [];
    const now = new Date();

    for (const project of projects) {
      const pId = project._id.toString();

      // Seed 5 Tasks for this project
      seededTasks.push(
        {
          title: `Analyze requirements for ${project.name}`,
          description: `Conduct stakeholder interviews and define detailed requirements document for ${project.name}.`,
          status: 'DONE',
          priority: 'HIGH',
          projectId: pId,
          assigneeId,
          dueDate: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        },
        {
          title: 'Design UI prototypes & wireframes',
          description: 'Create wireframes and design system components in Figma.',
          status: 'IN_REVIEW',
          priority: 'MEDIUM',
          projectId: pId,
          assigneeId,
          dueDate: new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000), // 4 days from now
        },
        {
          title: 'Implement database schema & migrations',
          description: 'Setup MongoDB schemas, validation decorators, and seed scripts.',
          status: 'IN_PROGRESS',
          priority: 'HIGH',
          projectId: pId,
          assigneeId,
          dueDate: new Date(now.getTime() + 8 * 24 * 60 * 60 * 1000), // 8 days from now
        },
        {
          title: 'Develop core API authentication endpoints',
          description: 'Implement JWT authentication, Refresh Token rotation, and role-based permissions guards.',
          status: 'TODO',
          priority: 'HIGH',
          projectId: pId,
          assigneeId: null, // Unassigned
          dueDate: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
        },
        {
          title: 'Setup production CI/CD deployment pipeline',
          description: 'Configure GitHub Actions workflow for automated testing and deployment.',
          status: 'TODO',
          priority: 'LOW',
          projectId: pId,
          assigneeId,
          dueDate: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        }
      );

      // Seed 2 Bugs for this project
      seededBugs.push(
        {
          title: 'CSS overlapping issues on dashboard sidebar',
          description: 'The sidebar container overlaps with main content on viewport widths between 768px and 1024px.',
          status: 'OPEN',
          severity: 'HIGH',
          projectId: pId,
          assigneeId,
        },
        {
          title: 'Session token expiration crashes local storage sync',
          description: 'If JWT token expires during active request, local storage sync helper throws uncaught exception.',
          status: 'IN_PROGRESS',
          severity: 'CRITICAL',
          projectId: pId,
          assigneeId: null,
        }
      );
    }

    await this.taskModel.insertMany(seededTasks);
    await this.bugModel.insertMany(seededBugs);

    this.logger.log(
      `Seeded ${seededTasks.length} tasks and ${seededBugs.length} bugs across ${projects.length} projects`,
    );
  }

  private async seedUsersAndTeams(): Promise<void> {
    const userCount = await this.userModel.countDocuments();
    if (userCount > 1) {
      return;
    }

    const defaultPassword = 'Admin@123';
    const passwordHash = await bcrypt.hash(defaultPassword, 10);

    const usersToCreate = [
      { name: 'Charlie Brown', email: 'charlie@peanuts.org', passwordHash, role: 'TEAM_LEAD', status: 'ACTIVE' as const },
      { name: 'Alice Smith', email: 'alice.smith@acme.com', passwordHash, role: 'DEVELOPER', status: 'ACTIVE' as const },
      { name: 'Bob Johnson', email: 'bob.johnson@starlight.io', passwordHash, role: 'DEVELOPER', status: 'ACTIVE' as const },
      { name: 'Diana Prince', email: 'diana@themiscera.co', passwordHash, role: 'MANAGER', status: 'ACTIVE' as const },
    ];

    const createdUsers = await this.userModel.insertMany(usersToCreate);
    this.logger.log(`Seeded ${createdUsers.length} extra users`);

    const teamCount = await this.teamModel.countDocuments();
    if (teamCount > 0) return;

    const charlie = createdUsers.find(u => u.role === 'TEAM_LEAD');
    const alice = createdUsers.find(u => u.name.startsWith('Alice'));
    const bob = createdUsers.find(u => u.name.startsWith('Bob'));

    if (charlie && alice && bob) {
      const team = await this.teamModel.create({
        name: 'Alpha Squad',
        description: 'Frontend & Core Platform Engineering',
        members: [
          { userId: charlie.id, name: charlie.name, email: charlie.email },
          { userId: alice.id, name: alice.name, email: alice.email },
          { userId: bob.id, name: bob.name, email: bob.email },
        ],
        leadUserId: charlie.id,
        memberCount: 3,
        notes: 'Core Focus: React UI components, dnd-kit kanban board, and theme customization. Team Standup: Monday & Thursday at 10:00 AM.',
        notesColor: 'blue',
      });
      this.logger.log(`Seeded Team "${team.name}" with 3 members`);
    }
  }
}
