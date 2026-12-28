import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Model } from 'mongoose';
import { EventsService } from './events.service';
import { Event } from './schemas/event.schema';
import { Reservation } from '../reservations/schemas/reservation.schema';

describe('EventsService', () => {
  const eventModel = {
    find: jest.fn(),
    create: jest.fn(),
    findById: jest.fn(),
  };
  const reservationModel = { exists: jest.fn() };
  const service = new EventsService(
    eventModel as unknown as Model<Event>,
    reservationModel as unknown as Model<Reservation>,
  );

  beforeEach(() => jest.clearAllMocks());

  it('creates an event', async () => {
    const input = { title: 'Workshop', date: '2027-04-10T09:00:00Z', venue: 'Nador', categories: [] };
    eventModel.create.mockResolvedValue(input);

    await expect(service.createEvent(input)).resolves.toEqual(input);
    expect(eventModel.create).toHaveBeenCalledWith(input);
  });

  it('filters and paginates events', async () => {
    const query = {
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([]),
    };
    eventModel.find.mockReturnValue(query);

    await service.findAll({ category: 'General', search: 'Nador', page: 2, limit: 5 });

    const filter = eventModel.find.mock.calls[0][0] as Record<string, unknown>;
    expect(filter['categories.name']).toEqual(/^General$/i);
    expect(filter.$or).toEqual([{ title: /Nador/i }, { venue: /Nador/i }]);
    expect(query.sort).toHaveBeenCalledWith({ _id: 1 });
    expect(query.skip).toHaveBeenCalledWith(5);
    expect(query.limit).toHaveBeenCalledWith(5);
  });

  it('returns 404 when an event is absent', async () => {
    eventModel.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });
    await expect(service.findWithId('650000000000000000000099')).rejects.toBeInstanceOf(NotFoundException);
  });
});
