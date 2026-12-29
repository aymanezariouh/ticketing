import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Role } from '../role.enum';

function hidePasswordHash(_document: unknown, result: Record<string, unknown>) {
  delete result.passwordHash;
  return result;
}

@Schema({
  timestamps: true,
  toJSON: { transform: hidePasswordHash },
  toObject: { transform: hidePasswordHash },
})
export class User {
  @Prop({ required: true, trim: true, lowercase: true, unique: true })
  email: string;

  @Prop({ required: true, select: false })
  passwordHash: string;

  @Prop({ type: String, required: true, enum: Object.values(Role), default: Role.User })
  role: Role;
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);
