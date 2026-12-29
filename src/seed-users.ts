import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { argon2id, hash } from 'argon2';
import { isEmail } from 'class-validator';
import { AppModule } from './app.module';
import { Role } from './users/role.enum';
import { UsersService } from './users/users.service';

async function seedUsers(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const config = app.get(ConfigService);
    const users = app.get(UsersService);
    const accounts = [
      { prefix: 'SEED_USER1', role: Role.User },
      { prefix: 'SEED_USER2', role: Role.User },
      { prefix: 'SEED_ADMIN', role: Role.Admin },
    ].map(({ prefix, role }) => {
      const email = config.get<string>(`${prefix}_EMAIL`)?.trim().toLowerCase();
      const password = config.get<string>(`${prefix}_PASSWORD`);
      if (!email || !isEmail(email) || !password || password.length < 8 || password.length > 128) {
        throw new Error(`Set ${prefix}_EMAIL and ${prefix}_PASSWORD (8 to 128 characters)`);
      }
      return { email, password, role };
    });

    if (new Set(accounts.map((account) => account.email)).size !== accounts.length) {
      throw new Error('Seed account emails must be distinct');
    }

    // Validate all inputs and existing roles before writing any account.
    for (const account of accounts) {
      const existing = await users.findByEmail(account.email);
      if (existing && existing.role !== account.role) {
        throw new Error('A seed account already exists with a different role; no roles were changed');
      }
    }

    for (const account of accounts) {
      if (await users.findByEmail(account.email)) continue;
      const passwordHash = await hash(account.password, { type: argon2id });
      await users.create(account.email, passwordHash, account.role);
    }
    console.log('Test accounts ready: two users and one administrator (existing accounts kept).');
  } finally {
    await app.close();
  }
}

void seedUsers().catch(() => {
  console.error('User seed failed. Check seed variables, distinct emails, existing roles and database access.');
  process.exitCode = 1;
});
