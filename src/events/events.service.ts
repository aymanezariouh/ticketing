import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Event } from './schemas/event.schema';
import { Model } from 'mongoose';
import { CreateEventDto } from './dto/CreateEventDto';
import { NotFoundException } from '@nestjs/common';
import { UpdateEventDto } from './dto/UpdateEventDto';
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
  async findWithId(id: string): Promise<Event> {
    const searchedEvent = await this.eventModel.findById(id).exec();
    if (!searchedEvent) {
      throw new NotFoundException('event not found');
    }
    return searchedEvent;
  }
  async deleteEvent(id: string): Promise<Event> {
    const searchedEvent = await this.eventModel.findByIdAndDelete(id).exec();
    if (!searchedEvent) {
      throw new NotFoundException('event not found');
    }
    return searchedEvent;
  }
  async updateEvents(id: string, changes: UpdateEventDto): Promise<Event> {
    const event = await this.eventModel
      .findByIdAndUpdate(id, changes, {
        returnDocument: 'after',
        runValidators: true,
      })
      .exec();
    if (!event) {
      throw new NotFoundException('Event not found!');
    }
    return event;
  }
}
