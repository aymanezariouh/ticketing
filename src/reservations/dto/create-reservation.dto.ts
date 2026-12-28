import { IsEmail, IsInt, IsMongoId, IsNotEmpty, IsString, Min } from 'class-validator';

export class CreateReservationDto {
  @IsMongoId()
  eventId: string;

  @IsMongoId()
  categoryId: string;

  @IsString()
  @IsNotEmpty()
  attendeeName: string;

  @IsEmail()
  attendeeEmail: string;

  @IsInt()
  @Min(1)
  quantity: number;
}
