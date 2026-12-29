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

References: [Nest configuration](https://docs.nestjs.com/application/configuration.md),
[Nest JWT](https://github.com/nestjs/jwt), [Nest Passport](https://github.com/nestjs/passport),
[Passport JWT](https://www.passportjs.org/packages/passport-jwt/).
