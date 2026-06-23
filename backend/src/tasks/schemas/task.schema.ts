import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type TaskDocument = HydratedDocument<Task>;

export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

@Schema({
  timestamps: true,
  collection: 'tasks',
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = ret._id;
      delete ret._id;
      return ret;
    },
  },
})
export class Task {
  @Prop({ trim: true, index: true, unique: true, sparse: true })
  key: string;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ trim: true, default: '' })
  description: string;

  @Prop({ required: true, enum: TASK_STATUSES, default: 'TODO', index: true })
  status: TaskStatus;

  @Prop({ required: true, enum: TASK_PRIORITIES, default: 'MEDIUM', index: true })
  priority: TaskPriority;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Project', required: true, index: true })
  projectId: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null, index: true })
  assigneeId: string | null;

  // Optional parent story (Epic → Story → Task hierarchy). null = standalone.
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Story', default: null, index: true })
  storyId: string | null;

  // Direct association to Sprints (for simplified workflow without epics/stories)
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Sprint', default: null, index: true })
  sprintId: string | null;

  @Prop({ default: false })
  flagged: boolean;

  @Prop({ type: [String], default: [] })
  labels: string[];

  // Cover gradient key (see frontend COVERS). '' = no cover.
  @Prop({ default: '' })
  cover: string;

  // Values for the project's custom field definitions, keyed by field `key`.
  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  customFields: Record<string, unknown>;

  @Prop({ default: false, index: true })
  archived: boolean;

  @Prop({ type: Date, default: null })
  dueDate: Date | null;

  @Prop({ type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Task' }], default: [] })
  dependencies: string[];

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Release', default: null, index: true })
  releaseId: string | null;

  @Prop({
    type: [
      {
        title: { type: String, required: true },
        completed: { type: Boolean, default: false },
        priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'MEDIUM' },
        assigneeId: { type: MongooseSchema.Types.ObjectId, ref: 'User', default: null },
        status: { type: String, enum: ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'], default: 'TODO' },
      },
    ],
    default: [],
  })
  subtasks: {
    id?: string;
    title: string;
    completed: boolean;
    priority: 'LOW' | 'MEDIUM' | 'HIGH';
    assigneeId: any | null;
    status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
  }[];

  @Prop({
    type: [
      {
        userId: { type: String, required: true },
        userName: { type: String, required: true },
        text: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
        editedAt: { type: Date, default: null },
        replies: {
          type: [
            {
              userId: { type: String, required: true },
              userName: { type: String, required: true },
              text: { type: String, required: true },
              createdAt: { type: Date, default: Date.now },
              editedAt: { type: Date, default: null },
            },
          ],
          default: [],
        },
        reactions: {
          type: [
            {
              emoji: { type: String, required: true },
              userIds: { type: [String], default: [] },
            },
          ],
          default: [],
        },
      },
    ],
    default: [],
  })
  comments: {
    id?: string;
    userId: string;
    userName: string;
    text: string;
    createdAt: Date;
    editedAt?: Date | null;
    replies?: {
      id?: string;
      userId: string;
      userName: string;
      text: string;
      createdAt: Date;
      editedAt?: Date | null;
    }[];
    reactions?: {
      emoji: string;
      userIds: string[];
    }[];
  }[];

  @Prop({
    type: [
      {
        userId: { type: String, required: true },
        userName: { type: String, required: true },
        durationMinutes: { type: Number, required: true },
        description: { type: String, default: '' },
        loggedAt: { type: Date, default: Date.now },
      },
    ],
    default: [],
  })
  workLogs: { id?: string; userId: string; userName: string; durationMinutes: number; description: string; loggedAt: Date }[];

  @Prop({
    type: [
      {
        userId: { type: String, required: true },
        userName: { type: String, required: true },
        action: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    default: [],
  })
  history: { id?: string; userId: string; userName: string; action: string; createdAt: Date }[];
}

export const TaskSchema = SchemaFactory.createForClass(Task);
