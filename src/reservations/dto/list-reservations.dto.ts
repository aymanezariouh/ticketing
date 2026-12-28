import { Type } from 'class-transformer';
import { IsEmail, IsIn, IsInt, IsMongoId, IsOptional, Max, Min } from 'class-validator';

export class ListReservationsDto {
  @IsOptional()
  @IsMongoId()
  eventId?: string;

  @IsOptional()
  @IsIn(['confirmed', 'cancelled'])
  status?: string;

  @IsOptional()
  @IsEmail()
  attendeeEmail?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
