import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type KudosDocument = HydratedDocument<Kudos>;

@Schema({ timestamps: true })
export class Kudos {
  @Prop({ required: true, type: Object })
  sender: { userId: string; name: string; email: string };

  @Prop({ required: true, type: Object })
  recipient: { userId: string; name: string; email: string };

  @Prop({ required: true, maxlength: 280 })
  message: string;

  @Prop({ type: Object })
  gif?: { url: string; previewUrl: string; width: number; height: number };

  @Prop()
  emoji?: string;

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ type: [String], default: [] })
  likes: string[];
}

export const KudosSchema = SchemaFactory.createForClass(Kudos);

KudosSchema.set('toJSON', {
  transform(_doc: unknown, ret: any) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
  },
});
