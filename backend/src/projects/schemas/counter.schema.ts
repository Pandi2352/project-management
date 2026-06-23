import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CounterDocument = HydratedDocument<Counter>;

/**
 * Simple atomic sequence counter. Used to generate sequential project keys
 * (PRJ-1, PRJ-2, ...) via an atomic findOneAndUpdate($inc) so concurrent
 * creates never collide on the same number.
 */
@Schema({ collection: 'counters' })
export class Counter {
  @Prop({ required: true, unique: true })
  name: string; // e.g. 'project_key'

  @Prop({ required: true, default: 0 })
  seq: number;
}

export const CounterSchema = SchemaFactory.createForClass(Counter);
