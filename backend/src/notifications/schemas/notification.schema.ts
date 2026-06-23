import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type NotificationDocument = HydratedDocument<Notification>;

@Schema({ timestamps: true })
export class Notification {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  userId: string;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  message: string;

  @Prop({ required: true, enum: ['MENTION', 'ASSIGNMENT', 'DUE_DATE', 'SYSTEM'], default: 'SYSTEM', index: true })
  type: string;

  @Prop({ required: true, default: false, index: true })
  read: boolean;

  @Prop({ default: '' })
  link?: string;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);

NotificationSchema.set('toJSON', {
  transform(_doc: unknown, ret: any) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
  },
});
