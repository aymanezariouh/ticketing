# Event ticketing API

A small NestJS REST API for events and ticket reservations. Events and their ticket categories are stored in MongoDB. Reservations reference an event and one of its categories.

## Start locally

1. Copy `.env.example` to `.env` if you do not already have a local file.
2. Generate a random `JWT_SECRET` (at least 32 characters) and set `JWT_EXPIRES_IN=3600` in `.env`.
3. Start MongoDB with `docker compose up -d mongo`.
4. Run `npm ci` and `npm run start:dev`.

The API listens on `http://localhost:3000` by default. Set `PORT`, `MONGODB_URI`, and `NODE_ENV` in `.env` as needed. The `.env` file is ignored by Git.

Authentication configuration is checked at startup. Generate a local signing secret with
`node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
`JWT_EXPIRES_IN` is a positive integer in seconds. `CORS_ORIGINS` is prepared for later use; CORS is not enabled yet.

To start both the API and MongoDB in Docker, run `docker compose up --build`. To stop them, run `docker compose down`.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run start:dev` | Start the API in watch mode |
| `npm run seed` | Insert three sample events without duplicating them |
| `npm run seed:users` | Prepare two local users and one admin using the six `SEED_*` variables |
| `npm run build` | Compile TypeScript |
| `npm run lint` | Check source with oxlint |
| `npm test` | Run unit and HTTP tests |
| `npm run test:e2e` | Run HTTP tests only |

Start MongoDB before running the seed. The seed uses fixed event IDs and keeps existing records when rerun.

## Endpoints

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/auth/register` | Create a standard user from email and password; returns 201 |
| POST | `/auth/login` | Validate credentials and return an `access_token`; returns 200 |
| GET | `/events` | List events; optional `category`, `search`, `from`, `to`, `page`, `limit` |
| POST | `/events` | Create an event with ticket categories |
| GET | `/events/:id` | Get one event |
| PATCH | `/events/:id` | Change title, date, or venue |
| DELETE | `/events/:id` | Delete an event without reservations |
| GET | `/reservations` | List reservations; optional `eventId`, `status`, `attendeeEmail`, `page`, `limit` |
| POST | `/reservations` | Reserve places in a ticket category |
| GET | `/reservations/:id` | Get one reservation with event information |
| PATCH | `/reservations/:id/cancel` | Cancel once and restore places |

`page` defaults to 1 and `limit` to 10 (maximum 100). Lists return arrays sorted by ID. `search` matches event title or venue; `category` matches a ticket category name; `from` and `to` bound the event date.

Create an event:

```json
{
  "title": "Nador Developer Day",
  "date": "2027-03-20T10:00:00Z",
  "venue": "Nador Cultural Center",
  "categories": [{ "name": "General", "price": 120, "capacity": 50 }]
}
```

To reserve, read the event response and use its `_id` and the chosen category's `_id`:

```json
{
  "eventId": "650000000000000000000001",
  "categoryId": "PUT_A_CATEGORY_ID_FROM_GET_EVENTS_HERE",
  "attendeeName": "Amina",
  "attendeeEmail": "amina@example.com",
  "quantity": 2
}
```

The category's `capacity` field tracks **places currently available**. Creating a reservation decrements it; cancellation restores it. The stock update checks availability atomically to prevent overselling. Events with reservations cannot be deleted, so cancellations can still restore stock. The API compensates for ordinary database errors between stock and reservation writes; a process crash in that small interval would require repair because this local MongoDB setup does not use multi-document transactions.

Invalid input and malformed IDs return 400. Missing events or reservations return 404. Insufficient stock, repeat cancellation, or deleting an event with reservations returns 409.

Registration requires a valid email and a password of 8 to 128 characters. A `role` field is rejected.
Emails are normalized, passwords are hashed with Argon2id, and duplicate emails return 409.
Login uses a generic 401 for incorrect credentials. Passwords and hashes never appear in responses.
The Passport JWT strategy is registered, but guards, roles and reservation ownership are future work:
existing event and reservation routes are still public. See the [authentication notes](docs/auth-implementation.md)
and [delivery report](docs/auth-delivery.md) for configuration, manual requests and verification results.

Real authentication database tests use `TEST_MONGODB_URI` and random isolated databases. For example, in PowerShell:

```powershell
$env:TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017'
npm test
npm run test:e2e
```

The tests drop only their own generated databases. Without this variable, the database suites are skipped.

See [architecture](docs/architecture.md), [data model](docs/data-model.md), [API contract](docs/api.md), and [Jira task plan](docs/tasks.md).
