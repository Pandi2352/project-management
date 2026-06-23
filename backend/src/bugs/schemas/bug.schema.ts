import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type BugDocument = HydratedDocument<Bug>;

export const BUG_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const;
export type BugStatus = (typeof BUG_STATUSES)[number];

export const BUG_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export type BugSeverity = (typeof BUG_SEVERITIES)[number];

@Schema({
  timestamps: true,
  collection: 'bugs',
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
export class Bug {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ trim: true, default: '' })
  description: string;

  @Prop({ required: true, enum: BUG_STATUSES, default: 'OPEN', index: true })
  status: BugStatus;

  @Prop({ required: true, enum: BUG_SEVERITIES, default: 'MEDIUM', index: true })
  severity: BugSeverity;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Project', required: true, index: true })
  projectId: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null, index: true })
  assigneeId: string | null;
}

export const BugSchema = SchemaFactory.createForClass(Bug);
