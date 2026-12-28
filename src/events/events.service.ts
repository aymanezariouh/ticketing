import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Event } from './schemas/event.schema';
import { Model, QueryFilter } from 'mongoose';
import { CreateEventDto } from './dto/CreateEventDto';
import { UpdateEventDto } from './dto/UpdateEventDto';
import { ListEventDto } from './dto/ListEventDto';
import { Reservation } from '../reservations/schemas/reservation.schema';

@Injectable()
export class EventsService {
  constructor(
    @InjectModel(Event.name)
    private readonly eventModel: Model<Event>,
    @InjectModel(Reservation.name)
    private readonly reservationModel: Model<Reservation>,
  ) {}
  async findAll(query: ListEventDto): Promise<Event[]> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;
    const filter: QueryFilter<Event> = {};

    if (query.category) {
      filter['categories.name'] = new RegExp(`^${this.escapeRegex(query.category)}$`, 'i');
    }
    if (query.search) {
      const search = new RegExp(this.escapeRegex(query.search), 'i');
      filter.$or = [{ title: search }, { venue: search }];
    }
    if (query.from || query.to) {
      if (query.from && query.to && new Date(query.from) > new Date(query.to)) {
        throw new BadRequestException('from must be before to');
      }
      filter.date = {};
      if (query.from) filter.date.$gte = new Date(query.from);
      if (query.to) {
        const end = new Date(query.to);
        if (/^\d{4}-\d{2}-\d{2}$/.test(query.to)) end.setUTCHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }

    return this.eventModel
      .find(filter)
      .sort({ _id: 1 })
      .skip(skip)
      .limit(limit)
      .exec();
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
    if (await this.reservationModel.exists({ event: id })) {
      throw new ConflictException('Event has reservations');
    }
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
