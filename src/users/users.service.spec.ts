import { ConflictException } from '@nestjs/common';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Model, mongo, Types } from 'mongoose';
import { randomBytes } from 'node:crypto';
import { Role } from './role.enum';
import { User, UserSchema } from './schemas/user.schema';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const model = { create: jest.fn(), findById: jest.fn(), findOne: jest.fn(), init: jest.fn() };
  const service = new UsersService(model as unknown as Model<User>);
  const user = { _id: new Types.ObjectId(), email: 'user@example.com', role: Role.User, passwordHash: randomBytes(32).toString('hex') };

  beforeEach(() => jest.resetAllMocks());

  it('normalizes email, defaults to user, and returns only public fields', async () => {
    model.create.mockResolvedValue(user);
    await expect(service.create(' User@Example.COM ', user.passwordHash))
      .resolves.toEqual({ id: user._id.toString(), email: user.email, role: Role.User });
    expect(model.create).toHaveBeenCalledWith({ email: user.email, passwordHash: user.passwordHash, role: Role.User });
  });

  it('handles MongoDB uniqueness conflicts', async () => {
    model.create.mockRejectedValue(new mongo.MongoServerError({ code: 11000, message: 'duplicate' }));
    await expect(service.create(user.email, user.passwordHash)).rejects.toBeInstanceOf(ConflictException);
  });

  it('preserves unrelated database failures', async () => {
    const error = new Error('database unavailable');
    model.create.mockRejectedValue(error);
    await expect(service.create(user.email, user.passwordHash)).rejects.toBe(error);
  });

  it('explicitly selects the hash only for credential lookup', async () => {
    const query = { select: jest.fn().mockReturnThis(), exec: jest.fn().mockResolvedValue(user) };
    model.findOne.mockReturnValue(query);
    await expect(service.findByEmailForLogin(' User@Example.COM ')).resolves.toBe(user);
    expect(model.findOne).toHaveBeenCalledWith({ email: user.email });
    expect(query.select).toHaveBeenCalledWith('+passwordHash');
  });

  it('returns safe identities for lookup and null for malformed or missing IDs', async () => {
    await expect(service.findById('invalid')).resolves.toBeNull();
    expect(model.findById).not.toHaveBeenCalled();
    model.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(user) });
    await expect(service.findById(user._id.toString())).resolves.not.toHaveProperty('passwordHash');
    model.findById.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });
    await expect(service.findById(new Types.ObjectId().toString())).resolves.toBeNull();
  });

  it('defines a unique email index and hides hashes in ordinary queries', () => {
    expect(UserSchema.indexes()).toContainEqual([{ email: 1 }, { unique: true }]);
    expect(UserSchema.path('passwordHash').options.select).toBe(false);
  });
});
