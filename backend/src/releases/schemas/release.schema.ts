import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type ReleaseDocument = HydratedDocument<Release>;

export const RELEASE_STATUSES = ['UNRELEASED', 'RELEASED', 'ARCHIVED'] as const;
export type ReleaseStatus = (typeof RELEASE_STATUSES)[number];

@Schema({
  timestamps: true,
  collection: 'releases',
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
export class Release {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ trim: true, default: '' })
  description: string;

  @Prop({ required: true, enum: RELEASE_STATUSES, default: 'UNRELEASED', index: true })
  status: ReleaseStatus;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Project', required: true, index: true })
  projectId: string;

  @Prop({ type: Date, default: null })
  startDate: Date | null;

  @Prop({ type: Date, default: null })
  releaseDate: Date | null;
}

export const ReleaseSchema = SchemaFactory.createForClass(Release);
