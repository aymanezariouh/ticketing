import { Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { argon2id, hash, verify } from 'argon2';
import { randomBytes } from 'node:crypto';
import { Role } from '../users/role.enum';
import { SafeUser } from '../users/safe-user.interface';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/RegisterDto';
import { LoginDto } from './dto/LoginDto';

@Injectable()
export class AuthService implements OnModuleInit {
  private dummyPasswordHash: string;

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async onModuleInit(): Promise<void> {
    // Unknown emails still perform a password comparison using a random dummy hash.
    this.dummyPasswordHash = await hash(randomBytes(32), { type: argon2id });
  }

  async register(data: RegisterDto): Promise<SafeUser> {
    const passwordHash = await hash(data.password, { type: argon2id });
    return this.usersService.create(data.email, passwordHash, Role.User);
  }

  async login(data: LoginDto): Promise<{ access_token: string }> {
    const user = await this.usersService.findByEmailForLogin(data.email);
    const passwordMatches = await verify(user?.passwordHash ?? this.dummyPasswordHash, data.password);
    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const accessToken = await this.jwtService.signAsync({ sub: user._id.toString(), role: user.role });
    return { access_token: accessToken };
  }
}
