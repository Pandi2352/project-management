import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type StoryDocument = HydratedDocument<Story>;

export const STORY_STATUSES = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'] as const;
export type StoryStatus = (typeof STORY_STATUSES)[number];

export const STORY_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type StoryPriority = (typeof STORY_PRIORITIES)[number];

@Schema({
  timestamps: true,
  collection: 'stories',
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
export class Story {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ trim: true, default: '' })
  description: string;

  @Prop({ required: true, enum: STORY_STATUSES, default: 'BACKLOG', index: true })
  status: StoryStatus;

  @Prop({ required: true, enum: STORY_PRIORITIES, default: 'MEDIUM' })
  priority: StoryPriority;

  @Prop({ default: 0, min: 0 })
  storyPoints: number;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Project', required: true, index: true })
  projectId: string;

  // null = not under an epic
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Epic', default: null, index: true })
  epicId: string | null;

  // null = backlog (not in any sprint)
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Sprint', default: null, index: true })
  sprintId: string | null;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null, index: true })
  assigneeId: string | null;
}

export const StorySchema = SchemaFactory.createForClass(Story);
