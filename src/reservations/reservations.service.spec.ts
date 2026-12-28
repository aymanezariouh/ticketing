import { ConflictException } from '@nestjs/common';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Model, Types } from 'mongoose';
import { Event } from '../events/schemas/event.schema';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { Reservation } from './schemas/reservation.schema';
import { ReservationsService } from './reservations.service';

describe('ReservationsService', () => {
  const categoryId = new Types.ObjectId();
  const eventId = new Types.ObjectId();
  const input: CreateReservationDto = {
    eventId: eventId.toString(),
    categoryId: categoryId.toString(),
    attendeeName: 'Amina',
    attendeeEmail: 'amina@example.com',
    quantity: 2,
  };
  const eventModel = {
    findById: jest.fn(),
    findOneAndUpdate: jest.fn(),
    updateOne: jest.fn(),
  };
  const reservationModel = {
    create: jest.fn(),
    findById: jest.fn(),
    findOneAndUpdate: jest.fn(),
    updateOne: jest.fn(),
  };
  const service = new ReservationsService(
    reservationModel as unknown as Model<Reservation>,
    eventModel as unknown as Model<Event>,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    eventModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ _id: eventId, categories: [{ _id: categoryId, capacity: 5 }] }),
    });
  });

  it('decrements stock and creates a valid reservation', async () => {
    eventModel.findOneAndUpdate.mockReturnValue({ exec: jest.fn().mockResolvedValue({ _id: eventId }) });
    reservationModel.create.mockResolvedValue({ status: 'confirmed' });

    await expect(service.create(input)).resolves.toEqual({ status: 'confirmed' });
    expect(eventModel.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ _id: eventId }),
      { $inc: { 'categories.$.capacity': -2 } },
      { returnDocument: 'after' },
    );
    expect(reservationModel.create).toHaveBeenCalledWith(expect.objectContaining({ quantity: 2 }));
  });

  it('rejects a reservation when stock is insufficient', async () => {
    eventModel.findOneAndUpdate.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });

    await expect(service.create(input)).rejects.toBeInstanceOf(ConflictException);
    expect(reservationModel.create).not.toHaveBeenCalled();
  });

  it('restores stock only on the first cancellation', async () => {
    const reservation = { _id: new Types.ObjectId(), event: eventId, categoryId, quantity: 2, status: 'confirmed' };
    reservationModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(reservation) });
    reservationModel.findOneAndUpdate.mockReturnValue({ exec: jest.fn().mockResolvedValue({ ...reservation, status: 'cancelled' }) });
    eventModel.updateOne.mockReturnValue({ exec: jest.fn().mockResolvedValue({ modifiedCount: 1 }) });

    await expect(service.cancel(reservation._id.toString())).resolves.toMatchObject({ status: 'cancelled' });
    expect(eventModel.updateOne).toHaveBeenCalledTimes(1);

    reservationModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue({ ...reservation, status: 'cancelled' }) });
    await expect(service.cancel(reservation._id.toString())).rejects.toBeInstanceOf(ConflictException);
    expect(eventModel.updateOne).toHaveBeenCalledTimes(1);
  });
});
