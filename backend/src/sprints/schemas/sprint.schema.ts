import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type SprintDocument = HydratedDocument<Sprint>;

export const SPRINT_STATUSES = ['PLANNED', 'ACTIVE', 'COMPLETED'] as const;
export type SprintStatus = (typeof SPRINT_STATUSES)[number];

@Schema({
  timestamps: true,
  collection: 'sprints',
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
export class Sprint {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ trim: true, default: '' })
  goal: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Project', required: true, index: true })
  projectId: string;

  @Prop({ required: true, enum: SPRINT_STATUSES, default: 'PLANNED', index: true })
  status: SprintStatus;

  @Prop({ type: Date, default: null })
  startDate: Date | null;

  @Prop({ type: Date, default: null })
  endDate: Date | null;
}

export const SprintSchema = SchemaFactory.createForClass(Sprint);
