import { describe, expect, it, jest } from '@jest/globals';
import { JwtService } from '@nestjs/jwt';
import { verify } from 'argon2';
import { randomBytes } from 'node:crypto';
import { Role } from '../users/role.enum';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

describe('AuthService registration', () => {
  it('hashes the password and explicitly assigns the user role', async () => {
    const create = jest.fn<UsersService['create']>().mockResolvedValue({ id: '650000000000000000000001', email: 'user@example.com', role: Role.User });
    const users = { create } as unknown as UsersService;
    const service = new AuthService(users, new JwtService());
    const password = randomBytes(24).toString('base64url');
    const input = { email: 'user@example.com', password, role: Role.Admin };
    const result = await service.register(input);
    const storedHash = create.mock.calls[0][1];
    expect(storedHash).toMatch(/^\$argon2id\$/);
    expect(await verify(storedHash, password)).toBe(true);
    expect(create).toHaveBeenCalledWith(input.email, storedHash, Role.User);
    expect(result).not.toHaveProperty('password');
    expect(result).not.toHaveProperty('passwordHash');
  });
});
