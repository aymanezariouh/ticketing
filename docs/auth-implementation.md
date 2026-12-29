# Authentication implementation: Day 1 and Passport only

## Scope and sources

This work covers TIC-12 through TIC-15 and only the Passport strategy from TIC-16.
The corresponding Jira descriptions and the TIC-11 epic were read on 2026-12-29.
The Simplonline link in TIC-11 was inaccessible; the supplied request and Jira acceptance criteria define this implementation.
No Jira statuses are changed.

The existing class-validator DTOs, global ValidationPipe, ConfigModule, Mongoose modules,
logging interceptor and Jest/Supertest setup are reused.
The first-party `@nestjs/authentication` package was considered, but this brief explicitly
requires JwtModule and a Passport JWT strategy, without its global guard or session features.

## Baseline verification (before authentication changes)

| Command (from backend) | Result |
| --- | --- |
| `npm run lint` | Passed |
| `npm run build` | Passed |
| `npm test` | 10 passed, 1 failed; 2 suites passed, 1 failed |
| `npm run test:e2e` | 4 passed, 1 failed |

Both failures are `Events HTTP > rejects null in a partial event update`:
`PATCH /events/:id` with `{ "title": null }` returns 200 instead of the expected 400.
The existing uncommitted UpdateEventDto uses IsOptional, which skips validation for null.
That edit and the existing ListEventDto edit are preserved and excluded from authentication commits.
The existing HTTP suite mocks EventsService; it is not a real MongoDB integration suite.

## Planned access rules (not enforced by this delivery)

| Route | Intended access in later tickets |
| --- | --- |
| GET /events | Visitor, user, admin |
| GET /events/:id | Visitor, user, admin |
| POST /events | Admin |
| PATCH /events/:id | Admin |
| DELETE /events/:id | Admin |
| POST /reservations | Authenticated user; identity from token |
| GET /reservations | User's own reservations; admin listing policy in later tickets |
| GET /reservations/:id | Owner; admin policy in later tickets |
| PATCH /reservations/:id/cancel | Owner; admin policy in later tickets |

Existing event and reservation controllers remain public until guards and ownership are implemented.

## Configuration

Copy `.env.example` to `.env` only if you do not already have a local file.
Set JWT_SECRET to a locally generated random secret of at least 32 characters.
Set JWT_EXPIRES_IN to a positive integer number of seconds, for example 3600.
Startup validates both variables before connecting to MongoDB and reports variable names only.
CORS_ORIGINS is prepared for later use; this delivery does not enable CORS.
Compose forwards the authentication configuration to the API container.
Never commit `.env`, passwords, signing secrets or access tokens.

## Users and local accounts

UsersModule owns MongoDB access. UsersService returns only `{ id, email, role }` for
ordinary operations; credential lookup explicitly selects passwordHash for AuthService.
The schema also strips passwordHash when a credential document is serialized.
A unique index on the trimmed, lowercase email handles concurrent registrations.
Module initialization waits for that index. Duplicate writes become a controlled 409.

For reproducible local accounts, put the six SEED_* variables from `.env.example` in
your ignored `.env`, then run `npm run seed:users`. Supply three distinct valid emails
and passwords of 8 to 128 characters. This creates two users and one admin, keeps
existing matching accounts and passwords, and refuses to change an existing account's role.
No public role assignment endpoint exists. Seeding is an explicit local administrator action.

The database integration suite requires TEST_MONGODB_URI, independently of the application
database. It creates a random database named ticketing_auth_test_* and drops only that database.
Without TEST_MONGODB_URI, those tests are explicitly skipped; unit and mocked HTTP tests still run.

## Registration

POST /auth/register accepts only email and password. Passwords must contain 8 to 128
characters and are never trimmed or lowercased. The email is trimmed and lowercased.
The existing global ValidationPipe rejects extra fields, including role, with 400.
AuthService hashes the password using Argon2id and explicitly creates a standard user.
Success returns 201 with `{ id, email, role }`; a duplicate email returns 409.
No password or hash is returned or logged. Argon2 uses a random salt for each hash.

## Login and JWT

POST /auth/login validates the same email and password formats. AuthService loads the hash,
compares it with Argon2, and returns the same 401 message for unknown emails and wrong
passwords. A randomly generated dummy hash lets unknown emails also perform a comparison.
Success returns 200 with `{ access_token }`. JwtModule is configured through ConfigService
and signs HS256 tokens containing only sub (the user ID), role, iat and exp.
JWT_EXPIRES_IN is numeric seconds, avoiding the ambiguity of unitless JWT duration strings.
A JWT is signed, not encrypted: do not put private data in its payload.

## Passport strategy (TIC-16 remains partial)

AuthModule registers PassportModule and JwtStrategy as a provider. The strategy extracts
only an Authorization Bearer token and accepts HS256 with the configured signing secret.
Passport checks signature and expiration before calling validate. validate requires a subject
and expiration, then loads the existing user by ID and returns `{ id, email, role }`.
The role comes from the current database record, so changed roles do not rely on stale claims.
Missing accounts and malformed subjects are rejected. A valid result becomes request.user
when Passport authentication is invoked. Body or query fields cannot replace that identity.

The HTTP test installs a test-only Passport middleware endpoint before Nest's fallback
handler to verify request.user and valid/invalid tokens. That endpoint is not part of the app.
No production JwtAuthGuard, RolesGuard, Roles decorator or route protection was added.

The remaining Day 2 work is the guard portion of TIC-16, event permissions (TIC-17),
CORS (TIC-20) and the global exception filter (TIC-21). Reservation ownership, refresh
tokens, rate limiting, Swagger and the remaining Day 3/4 backlog are outside this delivery.

## Authentication flow to explain during evaluation

1. The global ValidationPipe validates registration and refuses unexpected fields.
2. AuthService hashes the password; UsersService inserts a standard user with a unique email.
3. Login loads the hash explicitly and compares the supplied password using Argon2.
4. JwtService signs sub and role and adds issued-at and expiration times.
5. A client sends the token as Authorization: Bearer <token>.
6. When invoked, Passport extracts and verifies it, then JwtStrategy loads the user.
7. Passport sets request.user to the safe identity. A future guard will invoke this on real routes.

References: [Nest configuration](https://docs.nestjs.com/application/configuration.md),
[Nest JWT](https://github.com/nestjs/jwt), [Nest Passport](https://github.com/nestjs/passport),
[Passport JWT](https://www.passportjs.org/packages/passport-jwt/).
