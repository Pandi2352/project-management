import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type TeamDocument = HydratedDocument<Team>;

@Schema({ _id: false })
export class TeamMember {
  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  email: string;
}

export const TeamMemberSchema = SchemaFactory.createForClass(TeamMember);

@Schema({
  timestamps: true,
  collection: 'teams',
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
export class Team {
  @Prop({ required: true, trim: true, index: true })
  name: string;

  @Prop({ trim: true, default: '' })
  description: string;

  @Prop({ type: [TeamMemberSchema], default: [] })
  members: TeamMember[];

  @Prop({ type: String, default: null })
  leadUserId: string | null;

  @Prop({ default: 0 })
  memberCount: number;

  @Prop({ trim: true, default: '' })
  notes: string;

  @Prop({ trim: true, default: 'blue' })
  notesColor: string;
}

export const TeamSchema = SchemaFactory.createForClass(Team);
