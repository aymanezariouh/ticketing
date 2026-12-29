import { ConflictException, Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isObjectIdOrHexString, Model, mongo } from 'mongoose';
import { Role } from './role.enum';
import { SafeUser } from './safe-user.interface';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(@InjectModel(User.name) private readonly userModel: Model<User>) {}

  async onModuleInit(): Promise<void> {
    // Finish building the unique email index before accepting registrations.
    await this.userModel.init();
  }

  async create(email: string, passwordHash: string, role: Role = Role.User): Promise<SafeUser> {
    try {
      const user = await this.userModel.create({
        email: email.trim().toLowerCase(),
        passwordHash,
        role,
      });
      return this.toSafeUser(user);
    } catch (error: unknown) {
      if (error instanceof mongo.MongoServerError && error.code === 11000) {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  async findById(id: string): Promise<SafeUser | null> {
    if (!isObjectIdOrHexString(id)) return null;
    const user = await this.userModel.findById(id).exec();
    return user ? this.toSafeUser(user) : null;
  }

  async findByEmail(email: string): Promise<SafeUser | null> {
    const user = await this.userModel.findOne({ email: email.trim().toLowerCase() }).exec();
    return user ? this.toSafeUser(user) : null;
  }

  async findByEmailForLogin(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.trim().toLowerCase() })
      .select('+passwordHash')
      .exec();
  }

  private toSafeUser(user: UserDocument): SafeUser {
    return { id: user._id.toString(), email: user.email, role: user.role };
  }
}
