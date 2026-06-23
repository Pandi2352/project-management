import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type EpicDocument = HydratedDocument<Epic>;

export const EPIC_STATUSES = ['OPEN', 'IN_PROGRESS', 'DONE'] as const;
export type EpicStatus = (typeof EPIC_STATUSES)[number];

@Schema({
  timestamps: true,
  collection: 'epics',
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
export class Epic {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ trim: true, default: '' })
  description: string;

  @Prop({ required: true, enum: EPIC_STATUSES, default: 'OPEN', index: true })
  status: EpicStatus;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Project', required: true, index: true })
  projectId: string;

  @Prop({ default: '#6366f1' })
  color: string;
}

export const EpicSchema = SchemaFactory.createForClass(Epic);
