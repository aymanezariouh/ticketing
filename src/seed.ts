import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AppModule } from './app.module';
import { Event } from './events/schemas/event.schema';

const seedEvents = [
  {
    _id: new Types.ObjectId('650000000000000000000001'),
    title: 'Nador Developer Day',
    date: new Date('2027-03-20T10:00:00Z'),
    venue: 'Nador Cultural Center',
    categories: [
      { name: 'General', price: 120, capacity: 50 },
      { name: 'Student', price: 60, capacity: 30 },
    ],
  },
  {
    _id: new Types.ObjectId('650000000000000000000002'),
    title: 'API Workshop',
    date: new Date('2027-04-10T09:00:00Z'),
    venue: 'Nador Tech Hub',
    categories: [{ name: 'Workshop', price: 80, capacity: 25 }],
  },
  {
    _id: new Types.ObjectId('650000000000000000000003'),
    title: 'Community Tech Night',
    date: new Date('2027-05-05T18:00:00Z'),
    venue: 'City Library',
    categories: [{ name: 'General', price: 30, capacity: 100 }],
  },
];

async function seed(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const eventModel = app.get<Model<Event>>(getModelToken(Event.name));

    for (const event of seedEvents) {
      await eventModel
        .updateOne({ _id: event._id }, { $setOnInsert: event }, { upsert: true })
        .exec();
    }

    console.log(`Seeded ${seedEvents.length} events (existing records kept).`);
  } finally {
    await app.close();
  }
}

void seed().catch((error: unknown) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
