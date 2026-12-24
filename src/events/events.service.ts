import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Event } from './schemas/event.schema';
import { Model } from 'mongoose';
import { CreateEventDto } from './dto/CreateEventDto';
@Injectable()
export class EventsService {
  constructor(
    @InjectModel(Event.name)
    private readonly eventModel: Model<Event>,
  ) {}
  async findAll(): Promise<Event[]> {
    return this.eventModel.find().exec();
  }

  async createEvent(eventData: CreateEventDto): Promise<Event> {
    return this.eventModel.create(eventData);
  }
}
