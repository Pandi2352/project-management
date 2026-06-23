import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

export const USER_STATUSES = ['ACTIVE', 'INVITED', 'DISABLED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

@Schema({
  timestamps: true,
  collection: 'users',
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.passwordHash; // never expose the hash
      return ret;
    },
  },
})
export class User {
  createdAt?: Date;
  updatedAt?: Date;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true, index: true })
  email: string;

  // Excluded from query results by default; explicitly select it for auth.
  @Prop({ required: true, select: false })
  passwordHash: string;

  @Prop({ required: true, default: 'VIEWER', index: true })
  role: string; // role key (see SYSTEM_ROLES)

  @Prop({ required: true, enum: USER_STATUSES, default: 'INVITED', index: true })
  status: UserStatus;

  @Prop({ default: '' })
  avatarUrl: string;

  @Prop({ type: Date, default: null })
  lastLoginAt: Date | null;

  // Password-reset token (SHA-256 hash). Excluded from queries by default.
  @Prop({ type: String, default: null, select: false })
  resetTokenHash: string | null;

  @Prop({ type: Date, default: null, select: false })
  resetTokenExpiresAt: Date | null;

  // Personal preferences (theme, font)
  @Prop({ type: Object, default: { theme: 'royal-indigo', font: 'jakarta' } })
  preferences: {
    theme: string;
    font: string;
  };

  // Notification preferences
  @Prop({
    type: Object,
    default: {
      projectCreated: { email: true, push: false, inApp: true },
      projectUpdated: { email: true, push: true, inApp: true },
      taskAssigned: { email: true, push: true, inApp: true },
      commentMention: { email: false, push: true, inApp: true },
      deadlineReminder: { email: true, push: false, inApp: false },
      teamInvite: { email: true, push: false, inApp: true },
    },
  })
  notificationPreferences: Record<string, { email: boolean; push: boolean; inApp: boolean }>;
}

export const UserSchema = SchemaFactory.createForClass(User);
