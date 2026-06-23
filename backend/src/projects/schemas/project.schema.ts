import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ProjectDocument = HydratedDocument<Project>;

export const PROJECT_STATUSES = [
  'BACKLOG',
  'TODO',
  'IN_PROGRESS',
  'IN_REVIEW',
  'DONE',
  'CANCELLED',
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

/**
 * Embedded snapshot of the assigned Project Manager. Stored on the project so
 * the list/board can render without a separate users lookup. There is no users
 * collection yet (single-company MVP); this is intentionally denormalised.
 */
@Schema({ _id: false })
export class Assignee {
  @Prop({ required: true })
  id: string;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  email: string;
}

export const AssigneeSchema = SchemaFactory.createForClass(Assignee);

@Schema({
  timestamps: true,
  collection: 'projects',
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
export class Project {
  @Prop({ required: true, unique: true, index: true })
  key: string; // Auto-generated, e.g. PRJ-1

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, trim: true })
  client: string;

  @Prop({ required: true, trim: true, lowercase: true })
  email: string;

  @Prop({ trim: true, default: '' })
  phone: string;

  @Prop({
    required: true,
    enum: PROJECT_STATUSES,
    default: 'TODO',
    index: true,
  })
  status: ProjectStatus;

  @Prop({ type: AssigneeSchema, default: null })
  assignee: Assignee | null;

  @Prop({ type: AssigneeSchema, default: null })
  teamLead: Assignee | null;

  @Prop({ type: [AssigneeSchema], default: [] })
  developers: Assignee[];

  @Prop({ trim: true, default: 'default' })
  wallpaper: string;

  @Prop({ required: true, min: 0, default: 0 })
  budget: number;

  @Prop({ trim: true, default: '' })
  notes: string;

  // Project-scoped label catalogue. Tasks reference labels by `name`; `color`
  // is a palette key (see frontend LABEL_PALETTE) used to render colored pills.
  @Prop({
    type: [{ name: { type: String, required: true }, color: { type: String, default: 'slate' } }],
    default: [],
  })
  labels: { name: string; color: string }[];

  // Project-scoped custom field definitions applied to this project's tasks.
  @Prop({
    type: [
      {
        key: { type: String, required: true },
        label: { type: String, required: true },
        type: { type: String, enum: ['text', 'number', 'date', 'select', 'checkbox'], default: 'text' },
        options: { type: [String], default: [] },
      },
    ],
    default: [],
  })
  customFields: {
    key: string;
    label: string;
    type: 'text' | 'number' | 'date' | 'select' | 'checkbox';
    options?: string[];
  }[];
}

export const ProjectSchema = SchemaFactory.createForClass(Project);
