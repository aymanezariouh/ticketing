//title, date, and venue
import {
  IsNotEmpty,
  IsString,
  ValidateIf,
  IsDateString,
} from 'class-validator';

export class UpdateEventDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsNotEmpty()
  @IsString()
  title?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsDateString()
  date?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsNotEmpty()
  @IsString()
  venue?: string;
}
