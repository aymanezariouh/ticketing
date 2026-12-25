import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/CreateEventDto';
import { ObjectIdPipe } from '../pipes/object-id.pipe';
import { UpdateEventDto } from './dto/UpdateEventDto';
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
  DeleteEv(@Param('id', ObjectIdPipe) id: string) {
    return this.eventsService.deleteEvent(id);
  }

  @Patch(':id')
  updateEv(
    @Param('id', ObjectIdPipe) id: string,
    @Body() bodyData: UpdateEventDto,
  ) {
    return this.eventsService.updateEvents(id, bodyData);
  }
}
