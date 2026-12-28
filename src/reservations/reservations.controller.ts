import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ObjectIdPipe } from '../pipes/object-id.pipe';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ListReservationsDto } from './dto/list-reservations.dto';
import { ReservationsService } from './reservations.service';

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post()
  create(@Body() data: CreateReservationDto) {
    return this.reservationsService.create(data);
  }

  @Get()
  findAll(@Query() query: ListReservationsDto) {
    return this.reservationsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ObjectIdPipe) id: string) {
    return this.reservationsService.findOne(id);
  }

  @Patch(':id/cancel')
  cancel(@Param('id', ObjectIdPipe) id: string) {
    return this.reservationsService.cancel(id);
  }
}
