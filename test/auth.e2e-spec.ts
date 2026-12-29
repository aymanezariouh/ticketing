import { INestApplication, Logger, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getModelToken, MongooseModule } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Model } from 'mongoose';
import { randomBytes } from 'node:crypto';
import { verify } from 'argon2';
import request from 'supertest';
import passport from 'passport';
import { Express, Request, Response } from 'express';
import { AuthModule } from '../src/auth/auth.module';
import { RequestLoggingInterceptor } from '../src/interceptors/request-logging.interceptor';
import { User } from '../src/users/schemas/user.schema';
import { UsersService } from '../src/users/users.service';

const databaseTests = process.env.TEST_MONGODB_URI ? describe : describe.skip;

databaseTests('Authentication HTTP and MongoDB', () => {
  let app: INestApplication;
  let model: Model<User>;
  let users: UsersService;
  const password = randomBytes(24).toString('base64url');
  const dbName = `ticketing_auth_test_${randomBytes(8).toString('hex')}`;
  const registration = { email: ' User@Example.COM ', password };
  const secret = randomBytes(32).toString('hex');
  const tokenLifetime = 120;
  const log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ JWT_SECRET: secret, JWT_EXPIRES_IN: tokenLifetime })],
        }),
        MongooseModule.forRoot(process.env.TEST_MONGODB_URI!, { dbName }),
        AuthModule,
      ],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    app.useGlobalInterceptors(new RequestLoggingInterceptor());
    // Test-only invocation of the strategy: no production guard or protected route is added.
    const server = app.getHttpAdapter().getInstance<Express>();
    server.get('/__test/identity', passport.authenticate('jwt', { session: false }),
      (req: Request, res: Response) => res.json(req.user));
    await app.init();
    model = app.get<Model<User>>(getModelToken(User.name));
    users = app.get(UsersService);
  }, 30000);

  beforeEach(async () => { await model.deleteMany({}); log.mockClear(); });

  afterAll(async () => {
    if (model) await model.db.dropDatabase();
    if (app) await app.close();
    log.mockRestore();
  });

  it('registers with 201, stores a hash, and omits credentials from responses and logs', async () => {
    const response = await request(app.getHttpServer()).post('/auth/register').send(registration).expect(201);
    expect(response.body).toEqual({ id: expect.any(String), email: 'user@example.com', role: 'user' });
    const saved = await users.findByEmailForLogin('user@example.com');
    expect(saved?.passwordHash).toMatch(/^\$argon2id\$/);
    expect(await verify(saved!.passwordHash, password)).toBe(true);
    expect(JSON.stringify(log.mock.calls)).not.toContain(password);
    expect(JSON.stringify(log.mock.calls)).not.toContain(saved!.passwordHash);
  });

  it.each([
    {}, { email: 'invalid', password }, { email: 'user@example.com', password: 'short' },
    { email: 'user@example.com', password: 'x'.repeat(129) },
    { email: null, password }, { email: ['user@example.com'], password },
    { email: 'user@example.com', password: null },
    { ...registration, role: 'admin' },
  ])('rejects invalid registration or an injected role with 400 (case %#)', async (body) => {
    const response = await request(app.getHttpServer()).post('/auth/register').send(body).expect(400);
    expect(await model.countDocuments()).toBe(0);
    expect(JSON.stringify(response.body)).not.toContain(password);
    expect(JSON.stringify(log.mock.calls)).not.toContain(password);
  });

  it('returns a controlled 409 for an email duplicate after normalization', async () => {
    await request(app.getHttpServer()).post('/auth/register').send(registration).expect(201);
    const response = await request(app.getHttpServer()).post('/auth/register')
      .send({ email: 'USER@example.com', password }).expect(409);
    expect(response.body.message).toBe('Email is already registered');
    expect(await model.countDocuments()).toBe(1);
    expect(JSON.stringify(response.body)).not.toContain(password);
    expect(JSON.stringify(log.mock.calls)).not.toContain(password);
    expect(JSON.stringify(log.mock.calls)).not.toContain('$argon2');
  });

  it('configures JWT signing with the injected secret and expiration in seconds', async () => {
    const jwt = app.get(JwtService);
    const token = await jwt.signAsync({ sub: '650000000000000000000001', role: 'user' });
    const payload = await new JwtService({ secret }).verifyAsync<{ sub: string; iat: number; exp: number }>(token);
    expect(payload.exp - payload.iat).toBe(tokenLifetime);
    await expect(new JwtService({ secret: randomBytes(32).toString('hex') }).verifyAsync(token))
      .rejects.toThrow();
  });

  it('logs in with 200 and returns only a signed access token with minimal claims', async () => {
    const registered = await request(app.getHttpServer()).post('/auth/register').send(registration).expect(201);
    const response = await request(app.getHttpServer()).post('/auth/login').send(registration).expect(200);
    expect(response.body).toEqual({ access_token: expect.any(String) });
    const payload = await app.get(JwtService).verifyAsync<{ sub: string; role: string; iat: number; exp: number }>(response.body.access_token);
    expect(payload).toEqual({ sub: registered.body.id, role: 'user', iat: expect.any(Number), exp: expect.any(Number) });
    expect(payload.exp - payload.iat).toBe(tokenLifetime);
    expect(JSON.stringify(log.mock.calls)).not.toContain(password);
    expect(JSON.stringify(log.mock.calls)).not.toContain('$argon2');
    expect(JSON.stringify(log.mock.calls)).not.toContain(response.body.access_token);
  });

  it('returns the same generic 401 for a wrong password and an unknown email', async () => {
    await request(app.getHttpServer()).post('/auth/register').send(registration).expect(201);
    const wrongPassword = await request(app.getHttpServer()).post('/auth/login')
      .send({ email: 'user@example.com', password: randomBytes(24).toString('hex') }).expect(401);
    const unknown = await request(app.getHttpServer()).post('/auth/login')
      .send({ email: 'unknown@example.com', password }).expect(401);
    expect(wrongPassword.body).toEqual(unknown.body);
    expect(unknown.body.message).toBe('Invalid email or password');
    expect(unknown.body).not.toHaveProperty('access_token');
    expect(JSON.stringify(log.mock.calls)).not.toContain(password);
    expect(JSON.stringify(log.mock.calls)).not.toContain('$argon2');
  });

  it.each([{}, { email: 'bad', password }, { email: 'user@example.com' },
    { email: 'user@example.com', password: 12345678 }, { ...registration, role: 'admin' },
  ])('rejects invalid login data before querying credentials (case %#)', async (body) => {
    const lookup = jest.spyOn(users, 'findByEmailForLogin');
    try {
      await request(app.getHttpServer()).post('/auth/login').send(body).expect(400);
      expect(lookup).not.toHaveBeenCalled();
    } finally {
      lookup.mockRestore();
    }
  });

  it('lets Passport populate request.user with the current safe database identity', async () => {
    const registered = await request(app.getHttpServer()).post('/auth/register').send(registration).expect(201);
    const login = await request(app.getHttpServer()).post('/auth/login').send(registration).expect(200);
    const response = await request(app.getHttpServer()).get('/__test/identity?role=admin')
      .set('Authorization', `Bearer ${login.body.access_token}`).expect(200);
    expect(response.body).toEqual({ id: registered.body.id, email: 'user@example.com', role: 'user' });
    expect(response.body).not.toHaveProperty('passwordHash');

    await model.updateOne({ _id: registered.body.id }, { $set: { role: 'admin' } });
    const updated = await request(app.getHttpServer()).get('/__test/identity')
      .set('Authorization', `Bearer ${login.body.access_token}`).expect(200);
    expect(updated.body.role).toBe('admin');
  });

  it('rejects absent, malformed, expired, incorrectly signed and unsupported-algorithm tokens', async () => {
    const registered = await request(app.getHttpServer()).post('/auth/register').send(registration).expect(201);
    const jwt = app.get(JwtService);
    const claims = { sub: registered.body.id, role: 'user' };
    const expired = await jwt.signAsync(claims, { expiresIn: -1 });
    const wrongKey = await new JwtService({ secret: randomBytes(32).toString('hex') })
      .signAsync(claims, { expiresIn: tokenLifetime });
    const wrongAlgorithm = await jwt.signAsync(claims, { algorithm: 'HS384' });
    await request(app.getHttpServer()).get('/__test/identity').expect(401);
    for (const token of ['malformed', expired, wrongKey, wrongAlgorithm]) {
      await request(app.getHttpServer()).get('/__test/identity')
        .set('Authorization', `Bearer ${token}`).expect(401);
    }
    const valid = await jwt.signAsync(claims);
    await request(app.getHttpServer()).get(`/__test/identity?token=${valid}`).expect(401);
    await request(app.getHttpServer()).get('/__test/identity').set('Authorization', `Basic ${valid}`).expect(401);
  });

  it('rejects missing or malformed subjects, missing expiration and deleted accounts', async () => {
    const registered = await request(app.getHttpServer()).post('/auth/register').send(registration).expect(201);
    const jwt = app.get(JwtService);
    const tokens = [
      await jwt.signAsync({ role: 'user' }),
      await jwt.signAsync({ sub: { id: registered.body.id } }),
      await jwt.signAsync({ sub: 'invalid' }),
      await new JwtService({ secret }).signAsync({ sub: registered.body.id }),
    ];
    for (const token of tokens) {
      await request(app.getHttpServer()).get('/__test/identity')
        .set('Authorization', `Bearer ${token}`).expect(401);
    }
    const valid = await jwt.signAsync({ sub: registered.body.id, role: 'user' });
    await model.deleteOne({ _id: registered.body.id });
    await request(app.getHttpServer()).get('/__test/identity')
      .set('Authorization', `Bearer ${valid}`).expect(401);
  });
});
