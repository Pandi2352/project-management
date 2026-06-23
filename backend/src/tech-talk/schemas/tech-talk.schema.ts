import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type TechTalkDocument = HydratedDocument<TechTalk>;

@Schema({ _id: false })
export class TechTalkAuthor {
  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  email: string;
}

export const TechTalkAuthorSchema = SchemaFactory.createForClass(TechTalkAuthor);

@Schema({
  timestamps: true,
  collection: 'tech_talk',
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
export class TechTalk {
  @Prop({ required: true, trim: true, index: true })
  title: string;

  @Prop({ required: true, trim: true })
  content: string;

  @Prop({ type: TechTalkAuthorSchema, required: true })
  author: TechTalkAuthor;

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ type: [String], default: [] })
  likes: string[];

  @Prop({ default: 0 })
  likeCount: number;

  @Prop({ type: String, enum: ['draft', 'published'], default: 'published' })
  status: 'draft' | 'published';
}

export const TechTalkSchema = SchemaFactory.createForClass(TechTalk);
