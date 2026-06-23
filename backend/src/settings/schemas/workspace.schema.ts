import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type WorkspaceDocument = HydratedDocument<Workspace>;

@Schema({
  timestamps: true,
  collection: 'workspace_settings',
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
export class Workspace {
  @Prop({ required: true, trim: true, default: 'SprintIQ Workspace' })
  name: string;

  @Prop({ trim: true, default: '' })
  logoUrl: string;

  @Prop({ trim: true, default: 'Asia/Kolkata (UTC+5:30)' })
  timezone: string;

  @Prop({ trim: true, default: 'English' })
  language: string;
}

export const WorkspaceSchema = SchemaFactory.createForClass(Workspace);
