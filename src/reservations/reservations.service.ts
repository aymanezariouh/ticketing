import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, QueryFilter, Types } from 'mongoose';
import { Event } from '../events/schemas/event.schema';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ListReservationsDto } from './dto/list-reservations.dto';
import { Reservation } from './schemas/reservation.schema';

@Injectable()
export class ReservationsService {
  constructor(
    @InjectModel(Reservation.name)
    private readonly reservationModel: Model<Reservation>,
    @InjectModel(Event.name)
    private readonly eventModel: Model<Event>,
  ) {}

  async create(data: CreateReservationDto): Promise<Reservation> {
    const event = await this.eventModel.findById(data.eventId).exec();
    if (!event) throw new NotFoundException('Event not found');

    const category = event.categories.find((item) => item._id.toString() === data.categoryId);
    if (!category) throw new BadRequestException('Ticket category not found');

    const reserved = await this.eventModel
      .findOneAndUpdate(
        {
          _id: event._id,
          categories: { $elemMatch: { _id: category._id, capacity: { $gte: data.quantity } } },
        },
        { $inc: { 'categories.$.capacity': -data.quantity } },
        { returnDocument: 'after' },
      )
      .exec();
    if (!reserved) throw new ConflictException('Not enough places available');

    try {
      return await this.reservationModel.create({
        event: event._id,
        categoryId: category._id,
        attendeeName: data.attendeeName,
        attendeeEmail: data.attendeeEmail,
        quantity: data.quantity,
        status: 'confirmed',
      });
    } catch (error) {
      await this.eventModel
        .updateOne(
          { _id: event._id, 'categories._id': category._id },
          { $inc: { 'categories.$.capacity': data.quantity } },
        )
        .exec();
      throw error;
    }
  }

  async findAll(query: ListReservationsDto): Promise<Reservation[]> {
    const filter: QueryFilter<Reservation> = {};
    if (query.eventId) filter.event = new Types.ObjectId(query.eventId);
    if (query.status) filter.status = query.status;
    if (query.attendeeEmail) filter.attendeeEmail = query.attendeeEmail.toLowerCase();

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    return this.reservationModel
      .find(filter)
      .populate('event', 'title date venue')
      .sort({ _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .exec();
  }

  async findOne(id: string): Promise<Reservation> {
    const reservation = await this.reservationModel
      .findById(id)
      .populate('event', 'title date venue')
      .exec();
    if (!reservation) throw new NotFoundException('Reservation not found');
    return reservation;
  }

  async cancel(id: string): Promise<Reservation> {
    const current = await this.reservationModel.findById(id).exec();
    if (!current) throw new NotFoundException('Reservation not found');
    if (current.status === 'cancelled') throw new ConflictException('Reservation already cancelled');

    const cancelled = await this.reservationModel
      .findOneAndUpdate(
        { _id: id, status: 'confirmed' },
        { $set: { status: 'cancelled' } },
        { returnDocument: 'after' },
      )
      .exec();
    if (!cancelled) throw new ConflictException('Reservation already cancelled');

    try {
      const restored = await this.eventModel
        .updateOne(
          { _id: cancelled.event, 'categories._id': cancelled.categoryId },
          { $inc: { 'categories.$.capacity': cancelled.quantity } },
        )
        .exec();
      if (restored.modifiedCount !== 1) {
        throw new ConflictException('Ticket category unavailable for stock restoration');
      }
    } catch (error) {
      await this.reservationModel
        .updateOne({ _id: id, status: 'cancelled' }, { $set: { status: 'confirmed' } })
        .exec();
      throw error;
    }

    return cancelled;
  }
}
