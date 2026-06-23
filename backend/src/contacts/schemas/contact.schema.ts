import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type ContactDocument = HydratedDocument<Contact>;

export const CONTACT_STATUSES = [
  'LEAD',
  'CONTACT',
  'CUSTOMER',
  'INACTIVE',
] as const;

export type ContactStatus = (typeof CONTACT_STATUSES)[number];

@Schema({
  timestamps: true,
  collection: 'contacts',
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
export class Contact {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, trim: true, lowercase: true, index: true })
  email: string;

  @Prop({ trim: true, default: '' })
  phone: string;

  @Prop({ trim: true, default: '' })
  company: string;

  @Prop({ trim: true, default: '' })
  jobTitle: string;

  @Prop({
    required: true,
    enum: CONTACT_STATUSES,
    default: 'CONTACT',
    index: true,
  })
  status: ContactStatus;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Project', default: null, index: true })
  projectId: string | null;

  @Prop({ trim: true, default: '' })
  notes: string;
}

export const ContactSchema = SchemaFactory.createForClass(Contact);

