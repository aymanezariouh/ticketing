import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { EventSchema } from './schemas/event.schema';
import { Model } from 'mongoose';
import Module from 'module';

@Injectable()
export class EventsService {
    constructor(
         @InjectModel(Event.name)
        private readonly eventModel :Model<Event> ,
    ){
        
    }
    async findAll() : Promise <Event[]>{
return this.eventModel.find().exec()
    }
}
