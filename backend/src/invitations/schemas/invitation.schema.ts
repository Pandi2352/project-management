import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type InvitationDocument = HydratedDocument<Invitation>;

export const INVITATION_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'REVOKED',
  'EXPIRED',
] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

@Schema({
  timestamps: true,
  collection: 'invitations',
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.tokenHash; // never expose the token hash
      return ret;
    },
  },
})
export class Invitation {
  @Prop({ required: true, lowercase: true, trim: true, index: true })
  email: string;

  @Prop({ trim: true, default: '' })
  name: string;

  @Prop({ required: true, uppercase: true, trim: true })
  role: string; // role key

  // SHA-256 hash of the raw invite token (raw token only travels in the link).
  @Prop({ required: true, select: false })
  tokenHash: string;

  @Prop({
    required: true,
    enum: INVITATION_STATUSES,
    default: 'PENDING',
    index: true,
  })
  status: InvitationStatus;

  @Prop({ type: String, default: null })
  invitedBy: string | null; // user id of the inviter

  @Prop({ required: true, type: Date })
  expiresAt: Date;

  @Prop({ type: Date, default: null })
  acceptedAt: Date | null;
}

export const InvitationSchema = SchemaFactory.createForClass(Invitation);
