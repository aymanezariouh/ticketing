import { Injectable } from '@nestjs/common';
import { argon2id, hash } from 'argon2';
import { Role } from '../users/role.enum';
import { SafeUser } from '../users/safe-user.interface';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/RegisterDto';

@Injectable()
export class AuthService {
  constructor(private readonly usersService: UsersService) {}

  async register(data: RegisterDto): Promise<SafeUser> {
    const passwordHash = await hash(data.password, { type: argon2id });
    return this.usersService.create(data.email, passwordHash, Role.User);
  }
}
