# Day 1 authentication delivery and partial TIC-16

## Delivered scope

TIC-12, TIC-13, TIC-14 and TIC-15 are implemented. TIC-16 includes the Passport JWT
strategy only and remains partially completed. No Jira status was changed. No branch
was pushed or merged into main. The working branch is `feat/TIC-16-passport-strategy`.

The implementation reuses ConfigModule, ConfigService, the existing global ValidationPipe,
Mongoose, the request logger and the Jest/Supertest environment. Controllers remain thin.
UsersService owns user persistence, and AuthService owns registration and login logic.
Public registration always creates a standard user. The only admin creation mechanism
added is an explicit local seed command with credentials supplied through ignored environment configuration.

The second brief's TIC-11 epic and TIC-12 through TIC-16 descriptions were read in Jira.
The linked Simplonline page could not be accessed. No broader Day 2, 3 or 4 work was implemented.

## Files and purpose

All paths below are relative to backend/.

| File | Purpose |
| --- | --- |
| `src/config/validate-environment.ts` | Validate JWT_SECRET and convert JWT_EXPIRES_IN to numeric seconds at startup |
| `src/config/validate-environment.spec.ts` | Missing/short secret and invalid expiration checks |
| `src/users/role.enum.ts` | Roles restricted to user and admin |
| `src/users/safe-user.interface.ts` | Public identity type: id, email, role |
| `src/users/schemas/user.schema.ts` | Normalized unique email, hidden hash, default user role and safe serialization |
| `src/users/users.module.ts` | Register and export UsersService and its Mongoose model |
| `src/users/users.service.ts` | User creation, safe lookups, explicit credential lookup and duplicate conflict handling |
| `src/users/users.service.spec.ts` | Focused user persistence unit tests |
| `src/seed-users.ts` | Reproducible two-user/one-admin local seed without committed credentials |
| `src/auth/dto/RegisterDto.ts` | Registration email/password validation and email normalization |
| `src/auth/dto/LoginDto.ts` | Login input validation and email normalization |
| `src/auth/auth.controller.ts` | POST /auth/register and POST /auth/login |
| `src/auth/auth.service.ts` | Argon2id hashing/comparison and JWT generation |
| `src/auth/auth.service.spec.ts` | Real password hashing and forced standard-user role checks |
| `src/auth/auth.module.ts` | Wire users, configuration, JWT, Passport, controller and services |
| `src/auth/strategies/jwt.strategy.ts` | Bearer extraction, signature/expiration checks and current safe identity lookup |
| `src/app.module.ts` | Enable configuration validation, UsersModule and AuthModule |
| `test/users.integration.e2e-spec.ts` | Real MongoDB uniqueness, hash exclusion, serialization and role checks |
| `test/auth.e2e-spec.ts` | Real HTTP/database registration, login, JWT and test-only Passport invocation |
| `.env.example` | Document JWT, future CORS and optional seed variables without secrets |
| `compose.yaml` | Pass JWT and future CORS configuration into the API container |
| `package.json` | Authentication dependencies and seed:users command |
| `package-lock.json` | Reproducible dependency resolution |
| `README.md` | Startup instructions, auth endpoints, database tests and delivery links |
| `docs/auth-implementation.md` | Baseline, intended future permissions, design decisions and flow |
| `docs/auth-delivery.md` | This delivery report and manual verification instructions |

The existing `.gitignore` already excludes `.env`; it was verified and did not need modification.
Existing uncommitted ListEventDto and UpdateEventDto edits are preserved and excluded from all commits.

## Installed dependencies

| Dependency | Version installed | Why |
| --- | --- | --- |
| `@nestjs/jwt` | 12.0.6 | Injectable JwtModule/JwtService for signing tokens |
| `@nestjs/passport` | 12.0.3 | Nest PassportModule and PassportStrategy integration |
| `passport` | 0.7.0 | Authentication strategy execution and request.user |
| `passport-jwt` | 4.0.1 | Bearer token extraction and JWT verification |
| `argon2` | 0.45.3 | Salted Argon2id hashing and password comparison |
| `@types/passport-jwt` (development) | 4.0.2 | TypeScript types for the JWT strategy |

Nest's first-party authentication package was checked, but the requested JwtModule/Passport
workflow was retained. No authentication guards or additional validation libraries were added.

## Branches and implementation commits

Branches form a dependent chain from the existing feature/ticketing-backend branch:

1. `chore/TIC-12-auth-configuration`
2. `feat/TIC-13-user-model`
3. `feat/TIC-14-registration`
4. `feat/TIC-15-login-jwt`
5. `feat/TIC-16-passport-strategy`

Implementation commits, oldest first:

```text
b2fe06b6bbcdb8b1cb3a91cf921050c482c252cc chore(TIC-12): install JWT Passport and Argon2 dependencies
1218b55f70351c0c1c1b87b42314aff5653e23e1 chore(TIC-12): validate authentication configuration and record baseline
39f7e609778ff60d9fbda1b777b740f46465f941 feat(TIC-13): add users with unique emails and safe identities
8707a662123aff57318fe6476fceb64045014810 feat(TIC-13): seed local user and administrator accounts from environment
c4a31e09b81dc759c18ef5934d791987e7cdc2ce feat(TIC-14): register validated users with Argon2id password hashing
5fd2e9bcbb9918786ce9938d2cae78fb4529d125 feat(TIC-15): configure JWT signing through ConfigService
6d68a361b70344f4263fd48c06da8e48f5da0e65 feat(TIC-15): validate login credentials and issue expiring access tokens
6406edd23083e5ce4219819966425714731b0f10 feat(TIC-16): validate bearer tokens with Passport JWT strategy
```

The final documentation commit follows these eight commits. Its hash is included in the chat
handoff. To list every delivery commit, including this report's commit, run:

```powershell
git log --reverse --format='%h %s' feature/ticketing-backend..HEAD
```

Final working-tree status after committing the delivery consists only of these pre-existing edits:

```text
 M src/events/dto/ListEventDto.ts
 M src/events/dto/UpdateEventDto.ts
```

## Actual verification results

Tests ran against a separately launched local MongoDB 9.0 instance bound to 127.0.0.1:27417.
Database suites create random ticketing_auth_test_* databases and drop only those databases.
No application database was used. Docker's daemon was unavailable, so containers were not built or run.
Compose configuration validation passed with temporary environment values.

| Command / check | Result |
| --- | --- |
| Baseline npm run lint | Passed |
| Baseline npm run build | Passed |
| Baseline npm test | 10 passed, 1 failed (3 suites) |
| Baseline npm run test:e2e | 4 passed, 1 failed |
| Final npm run lint | Passed |
| Final npm run build | Passed |
| Final npm test with TEST_MONGODB_URI | 51 passed, 1 pre-existing failure; 7 suites passed, 1 failed |
| Final npm run test:e2e with TEST_MONGODB_URI | 28 passed, 1 pre-existing failure; 2 suites passed, 1 failed |
| All 41 added tests | Passed in the complete run |
| Startup without JWT_SECRET | Compiled application exits with a clear error that exposes no values |
| User seed, run twice | Exactly two users and one admin; hashes verify; existing hashes/roles unchanged |
| Compiled root module admin login | 200, signed admin token with configured expiration |
| Real existing event/reservation flow | CRUD/filtering, stock decrement, cancellation restoration, repeat-cancel 409 and deletion conflict passed |
| git check-ignore .env | Passed; .env is not tracked |

The single baseline and final failure is `Events HTTP > rejects null in a partial event update`.
It expects 400 but gets 200 because the existing uncommitted UpdateEventDto uses IsOptional,
which skips null. This user edit was preserved; no authentication regression was found.

The final suite checks successful/invalid registration, duplicate normalized emails, concurrent
uniqueness conflicts, real password hashing, injected admin role rejection, login success and
failure, unknown email, JWT claims and configured expiration, safe responses/logging, Bearer
extraction, missing/malformed/expired/wrong-key/wrong-algorithm tokens, missing expiration,
deleted users and current database roles in request.user.

Installation emitted engine warnings for the existing CLI/schematics dependency tree:
the installed Node 24.11.0 is below its declared Node 24.15.0 range. Build and tests still ran.
npm also reported 24 dependency vulnerabilities during installation; no automatic dependency
upgrade or audit fix was applied outside this scope.

## Environment and manual HTTP requests

Required application variables:

| Variable | Configure locally |
| --- | --- |
| MONGODB_URI | Existing MongoDB application connection string |
| PORT | Existing listener port, default 3000 |
| NODE_ENV | development or production as appropriate |
| JWT_SECRET | Generate at least 32 random characters; never commit it |
| JWT_EXPIRES_IN | Positive integer seconds, e.g. 3600 |
| CORS_ORIGINS | Prepared comma-separated origins; no CORS behavior yet |
| SEED_USER1_EMAIL / SEED_USER1_PASSWORD | Optional local seed user 1 credentials |
| SEED_USER2_EMAIL / SEED_USER2_PASSWORD | Optional local seed user 2 credentials |
| SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD | Optional local seed administrator credentials |
| TEST_MONGODB_URI | Test runner only; independent server URI for isolated integration databases |

Generate JWT_SECRET locally with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Put the result and JWT_EXPIRES_IN=3600 into your existing ignored `.env`. Local secrets were
not inserted automatically. To seed, supply all six SEED_* variables with distinct emails
and passwords of 8 to 128 characters, then run `npm run seed:users`.

After starting MongoDB and the app, run these PowerShell requests. The password is entered
at a masked prompt rather than committed in a request file:

```powershell
$baseUrl = 'http://localhost:3000'
$email = Read-Host 'Test email'
$passwordInput = Read-Host 'Test password (8 to 128 characters)' -AsSecureString
$credential = New-Object System.Management.Automation.PSCredential ($email, $passwordInput)
$body = @{ email = $email; password = $credential.GetNetworkCredential().Password } | ConvertTo-Json

# 201 with id, normalized email and role=user.
Invoke-RestMethod -Method Post -Uri "$baseUrl/auth/register" -ContentType 'application/json' -Body $body

# 200 with access_token. Keep the token local.
$login = Invoke-RestMethod -Method Post -Uri "$baseUrl/auth/login" -ContentType 'application/json' -Body $body

# Repeating registration returns 409.
Invoke-RestMethod -Method Post -Uri "$baseUrl/auth/register" -ContentType 'application/json' -Body $body

# Invalid email/password returns 400.
$invalid = @{ email = 'invalid'; password = 'short' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$baseUrl/auth/register" -ContentType 'application/json' -Body $invalid

# Injected role returns 400, even with otherwise valid input.
$adminAttempt = @{ email = $email; password = $credential.GetNetworkCredential().Password; role = 'admin' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$baseUrl/auth/register" -ContentType 'application/json' -Body $adminAttempt
```

For a 401, repeat login with a different password of valid length or an unknown valid email.
Both return `Invalid email or password` with the same response shape. Existing event and
reservation routes are public in this delivery, so sending a token there does not yet test
Passport. The isolated HTTP test fixture invokes it without shipping a protected endpoint.

To reproduce the integration checks against a running test server:

```powershell
$env:TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017'
npm run lint
npm run build
npm test
npm run test:e2e
```

Without TEST_MONGODB_URI the real database suites are explicitly skipped. The scripts do
not silently fall back to MONGODB_URI. Authentication secrets and passwords in tests are generated at runtime.

## Evaluation notes and remaining work

Read [authentication implementation](auth-implementation.md) for the simple registration →
hashing → login → JWT signing → Passport verification → database identity → request.user flow.

Be ready to explain the difference between DTO validation and a database unique index,
why role is assigned explicitly, why passwordHash has select:false, why login must opt into
loading it, why password comparison uses Argon2 instead of comparing two newly salted hashes,
and why a signed JWT's payload is readable. The strategy returns the current database role
and rejects deleted accounts rather than trusting the JWT as a permanent user record.

Day 2 still needs the production guard portion of TIC-16, role permissions on events
(TIC-17), CORS implementation (TIC-20) and the global exception filter (TIC-21).
The remaining reservation ownership and Day 3/4 tasks are untouched. TIC-16 remains partial.
