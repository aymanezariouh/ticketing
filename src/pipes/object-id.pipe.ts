import { Injectable } from '@nestjs/common';
import { isObjectIdOrHexString } from 'mongoose';
import { PipeTransform, BadRequestException } from '@nestjs/common';

@Injectable()
export class ObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!isObjectIdOrHexString(value)) {
      throw new BadRequestException('invalid id ');
    }
    return value;
  }
}
