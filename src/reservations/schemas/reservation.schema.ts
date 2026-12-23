import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';
import { Event } from '../../events/schemas/event.schema';
import { TicketCategory } from '../../events/schemas/ticket-category.schema';

@Schema({ timestamps: true })
export class Reservation {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: Event.name, required: true })
  event: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  categoryId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  attendeeName: string;

  @Prop({ required: true, trim: true, lowercase: true })
  attendeeEmail: string;

  @Prop({ required: true, min: 1 })
  quantity: number;

  @Prop({ enum: ['pending', 'confirmed', 'cancelled'], default: 'pending' })
  status: string;
}

export const ReservationSchema = SchemaFactory.createForClass(Reservation);
