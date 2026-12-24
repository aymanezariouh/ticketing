import { Body, Controller, Get, Post } from '@nestjs/common';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/CreateEventDto';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  getevents() {
    console.log('khdam');
    return this.eventsService.findAll();
  }
  @Post()
  Create(@Body() eventData: CreateEventDto) {
    console.log('tcrea');
    return this.eventsService.createEvent(eventData);
  }
}
