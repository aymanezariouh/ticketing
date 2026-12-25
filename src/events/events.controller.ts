import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/CreateEventDto';
import { ObjectIdPipe } from '../pipes/object-id.pipe';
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

  @Get(':id')
  getbyid(@Param('id', ObjectIdPipe) id: string) {
    return this.eventsService.findWithId(id);
  }

  @Delete(':id')
  deleteEvent(@Param('id', ObjectIdPipe) id: string) {
    return this.eventsService.deleteEvent(id);
  }
}
