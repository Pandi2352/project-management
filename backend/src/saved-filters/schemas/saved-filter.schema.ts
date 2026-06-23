import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type SavedFilterDocument = HydratedDocument<SavedFilter>;

@Schema({
  timestamps: true,
  collection: 'saved_filters',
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
export class SavedFilter {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  userId: string;

  @Prop({ required: true, trim: true })
  name: string;

  // Which entity the filter searches: 'tasks' | 'bugs'.
  @Prop({ required: true, enum: ['tasks', 'bugs'], default: 'tasks' })
  type: string;

  // Free-form criteria (q, status, priority/severity, assigneeId, projectId, label).
  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  criteria: Record<string, unknown>;
}

export const SavedFilterSchema = SchemaFactory.createForClass(SavedFilter);
