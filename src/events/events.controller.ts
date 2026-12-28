import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/CreateEventDto';
import { ObjectIdPipe } from '../pipes/object-id.pipe';
import { UpdateEventDto } from './dto/UpdateEventDto';
import { ListEventDto } from './dto/ListEventDto';
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  getevents(@Query() pagesQ: ListEventDto) {
    return this.eventsService.findAll(pagesQ);
  }
  @Post()
  Create(@Body() eventData: CreateEventDto) {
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
