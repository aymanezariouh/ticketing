import { INestApplicationContext } from '@nestjs/common';
import { getModelToken, MongooseModule } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import { Model } from 'mongoose';
import { randomBytes } from 'node:crypto';
import { argon2id, hash, verify } from 'argon2';
import { Role } from '../src/users/role.enum';
import { User } from '../src/users/schemas/user.schema';
import { UsersModule } from '../src/users/users.module';
import { UsersService } from '../src/users/users.service';

// An explicit test URI is required; these tests never use MONGODB_URI or .env.
const databaseTests = process.env.TEST_MONGODB_URI ? describe : describe.skip;

databaseTests('Users MongoDB integration', () => {
  let app: INestApplicationContext;
  let users: UsersService;
  let model: Model<User>;
  let passwordHash: string;
  const password = randomBytes(24).toString('base64url');
  const dbName = `ticketing_auth_test_${randomBytes(8).toString('hex')}`;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [MongooseModule.forRoot(process.env.TEST_MONGODB_URI!, { dbName }), UsersModule],
    }).compile();
    app = module;
    await app.init();
    users = app.get(UsersService);
    model = app.get<Model<User>>(getModelToken(User.name));
    passwordHash = await hash(password, { type: argon2id });
  }, 30000);

  beforeEach(async () => { await model.deleteMany({}); });

  afterAll(async () => {
    if (model) await model.db.dropDatabase();
    if (app) await app.close();
  });

  it('normalizes emails, persists an Argon2id hash, and excludes it from ordinary queries', async () => {
    const user = await users.create(' User@Example.COM ', passwordHash);
    expect(user).toEqual({ id: expect.any(String), email: 'user@example.com', role: Role.User });
    const ordinary = await model.findById(user.id).exec();
    expect(ordinary?.passwordHash).toBeUndefined();
    const credentials = await users.findByEmailForLogin('USER@example.com');
    expect(credentials?.passwordHash).toMatch(/^\$argon2id\$/);
    expect(await verify(credentials!.passwordHash, password)).toBe(true);
    expect(credentials!.toJSON()).not.toHaveProperty('passwordHash');
    expect(credentials!.toObject()).not.toHaveProperty('passwordHash');
  });

  it('enforces uniqueness for concurrent normalized registrations', async () => {
    const results = await Promise.allSettled([
      users.create('USER@example.com', passwordHash),
      users.create(' user@example.com ', passwordHash),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.find((result) => result.status === 'rejected'))
      .toMatchObject({ reason: { status: 409 } });
    expect(await model.countDocuments()).toBe(1);
  });

  it('restricts roles to user or admin', async () => {
    await expect(model.create({ email: 'role@example.com', passwordHash, role: 'owner' }))
      .rejects.toThrow();
    await expect(users.create('admin@example.com', passwordHash, Role.Admin))
      .resolves.toMatchObject({ role: Role.Admin });
  });
});
