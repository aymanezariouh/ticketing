import { INestApplication, NotFoundException, ValidationPipe } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { EventsController } from '../src/events/events.controller';
import { EventsService } from '../src/events/events.service';

describe('Events HTTP', () => {
  let app: INestApplication;
  const service = {
    findAll: jest.fn(),
    findWithId: jest.fn(),
    createEvent: jest.fn(),
    updateEvents: jest.fn(),
    deleteEvent: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [{ provide: EventsService, useValue: service }],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
  });

  afterAll(async () => app.close());
  beforeEach(() => jest.clearAllMocks());

  const validEvent = {
    title: 'Nador Workshop',
    date: '2027-04-10T09:00:00Z',
    venue: 'Tech Hub',
    categories: [{ name: 'General', price: 50, capacity: 10 }],
  };

  it('rejects invalid event data with 400', async () => {
    await request(app.getHttpServer()).post('/events').send({ ...validEvent, categories: [{ name: 'General', price: -1, capacity: 10 }] }).expect(400);
    expect(service.createEvent).not.toHaveBeenCalled();
  });

  it('accepts valid event data with 201', async () => {
    service.createEvent.mockResolvedValue({ _id: '650000000000000000000001', ...validEvent });
    await request(app.getHttpServer()).post('/events').send(validEvent).expect(201);
    expect(service.createEvent).toHaveBeenCalledWith(expect.objectContaining({ title: validEvent.title }));
  });

  it('rejects a malformed event ID with 400', async () => {
    await request(app.getHttpServer()).get('/events/abc').expect(400);
  });

  it('returns 404 for an absent event', async () => {
    service.findWithId.mockRejectedValue(new NotFoundException('Event not found'));
    await request(app.getHttpServer()).get('/events/650000000000000000000099').expect(404);
  });

  it('rejects null in a partial event update', async () => {
    await request(app.getHttpServer())
      .patch('/events/650000000000000000000001')
      .send({ title: null })
      .expect(400);
    expect(service.updateEvents).not.toHaveBeenCalled();
  });
});
