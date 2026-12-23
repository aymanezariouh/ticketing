import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { TicketCategory, TicketCategorySchema } from './ticket-category.schema';

@Schema({ timestamps: true })
export class Event {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true })
  date: Date;

  @Prop({ required: true, trim: true })
  venue: string;

  // Categories are stored inside the event document.
  @Prop({ type: [TicketCategorySchema], default: [] })
  categories: TicketCategory[];
}

export const EventSchema = SchemaFactory.createForClass(Event);
