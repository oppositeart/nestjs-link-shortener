# NestJS Link Shortener

A URL shortener REST API built with NestJS, Prisma and PostgreSQL. Registered users create short links, every visit to a short link is recorded, and the link owner can see visit statistics by browser and by country.

## Features

- **Authentication with JWT.** A short-lived access token is returned in the response body; a long-lived refresh token is stored in an `httpOnly` cookie.
- **Short links.** Each link gets a random 8-character code (`[0-9a-zA-Z]`). If a generated code already exists, a new one is tried.
- **Redirects with click tracking.** Opening `/<code>` redirects to the original URL and saves the visitor's IP address and `User-Agent`.
- **Statistics.** The link owner can see how many visits came from each browser and from each country.

## Tech stack

| Area        | Tools                                                                   |
| ----------- | ----------------------------------------------------------------------- |
| Framework   | NestJS 12, Express 5, TypeScript (ES modules)                           |
| Database    | PostgreSQL, Prisma 7 with the `@prisma/adapter-pg` driver adapter       |
| Auth        | `@nestjs/jwt`, Passport (`passport-jwt`), `argon2` for password hashing |
| Validation  | `class-validator`, `class-transformer`                                  |
| Statistics  | `ua-parser-js` (browser), `geoip-country` (country from IP)             |
| Short codes | `nanoid`                                                                |
| Tooling     | Vitest, oxlint, Prettier                                                |

## Project structure

```
src/
├── main.ts                 # bootstrap: validation pipe, cookie parser
├── app.module.ts           # root module, config
├── app.controller.ts       # GET /:code: redirect and click tracking
├── api/                    # everything here is served under /api
│   ├── api.module.ts
│   ├── auth/               # register, login, refresh, logout
│   ├── link/               # create, list and delete short links
│   └── statistics/         # browser and country stats
├── common/
│   ├── decorators/         # @Authorization, @CurrentUser, @ClientIp, @UserAgent
│   ├── guards/             # JWT guard
│   ├── strategies/         # Passport JWT strategy
│   └── utils/
├── config/                 # JWT module config
├── infra/prisma/           # PrismaService (global module)
└── generated/prisma/       # generated Prisma client
prisma/
├── schema.prisma           # User, Link, Click models
└── migrations/             # SQL migrations
```

## Data model

- **User**: `name`, unique `email`, hashed `password`. Has many links. The password is left out of every query result by default.
- **Link**: `originalUrl`, unique `shortCode`, owner `userId`. Has many clicks. Deleted with its user.
- **Click**: `ipAddress` and `userAgent` (both optional), `linkId`. Deleted with its link.

## Getting started

### Requirements

- Node.js 24
- PostgreSQL

### 1. Install dependencies

```bash
npm install
```

### 2. Create the `.env` file

Create a `.env` file in the project root. A `.env.local` file is also read, and its values take priority.

```dotenv
NODE_ENV=development
PORT=3000
APP_URL=http://localhost:3000

DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/link_shortener

JWT_SECRET=change-me
JWT_REFRESH_SECRET=change-me-too
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL=7d

COOKIE_DOMAIN=localhost
```

| Variable             | Description                                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------ |
| `NODE_ENV`           | `development` turns off the `secure` flag on the refresh-token cookie so it works over plain HTTP. Required. |
| `PORT`               | HTTP port. Optional, defaults to `3000`.                                                                     |
| `APP_URL`            | Public base URL, used to build short links (`APP_URL/<code>`). No trailing slash.                            |
| `DATABASE_URL`       | PostgreSQL connection string.                                                                                |
| `JWT_SECRET`         | Secret for signing access tokens.                                                                            |
| `JWT_REFRESH_SECRET` | Secret for signing refresh tokens. Use a different value from `JWT_SECRET`.                                  |
| `JWT_ACCESS_TTL`     | Access token lifetime, in [`ms`](https://github.com/vercel/ms) format (`15m`, `1h`).                         |
| `JWT_REFRESH_TTL`    | Refresh token lifetime, same format (`7d`). Also used as the cookie's max age.                               |
| `COOKIE_DOMAIN`      | Domain of the refresh-token cookie.                                                                          |

### 3. Set up the database

Apply the migrations to create the tables:

```bash
npx prisma migrate deploy
```

Generate the Prisma client:

```bash
npx prisma generate
```

The Prisma CLI reads its settings from `prisma7.config.ts`.

When you change `prisma/schema.prisma`, create a new migration and commit the folder it adds:

```bash
npx prisma migrate dev --name <what_changed>
```

### 4. Run the app

```bash
# development, with watch mode
npm run start:dev

# production
npm run build
npm run start:prod
```

## API

All API routes start with `/api`. The short-link redirect is the only route at the root, so short URLs stay short.

Routes marked 🔒 need an `Authorization: Bearer <accessToken>` header.

### Auth

| Method | Route                | Body                                  | Response                                                     |
| ------ | -------------------- | ------------------------------------- | ------------------------------------------------------------ |
| `POST` | `/api/auth/register` | `{ "name", "email", "password" }`     | `201` `{ "accessToken" }` and sets the `refreshToken` cookie |
| `POST` | `/api/auth/login`    | `{ "email", "password" }`             | `200` `{ "accessToken" }` and sets the `refreshToken` cookie |
| `POST` | `/api/auth/refresh`  | none (uses the `refreshToken` cookie) | `200` `{ "accessToken" }` and sets a new cookie              |
| `POST` | `/api/auth/logout`   | none                                  | `200` `true` and clears the cookie                           |

Validation rules: `name` is 3–32 characters, `email` must be a valid email, and `password` is 8–32 characters. Unknown fields in the body are rejected with `400`.

### Links

| Method   | Route               | Body                                       | Response                                                             |
| -------- | ------------------- | ------------------------------------------ | -------------------------------------------------------------------- |
| `POST`   | `/api/links` 🔒     | `{ "originalUrl": "https://example.com" }` | `201` `{ "link": "http://localhost:3000/aB3dE9xZ" }`                 |
| `GET`    | `/api/links` 🔒     | none                                       | `200` list of the current user's links, newest first                 |
| `DELETE` | `/api/links/:id` 🔒 | none                                       | `204`, or `404` if the link doesn't exist or belongs to another user |

`originalUrl` must be a full `http://` or `https://` URL.

Each item returned by `GET /api/links` looks like this:

```json
{
  "id": "6f1c2c1e-8a4b-4f0e-9a51-3a0f6c2d9b7e",
  "originalUrl": "https://example.com",
  "shortCode": "aB3dE9xZ",
  "userId": "0d7c5c8e-2f1a-4c55-8f3e-1b2a3c4d5e6f",
  "createdAt": "2026-12-04T10:00:00.000Z",
  "updatedAt": "2026-12-04T10:00:00.000Z",
  "link": "http://localhost:3000/aB3dE9xZ"
}
```

Use its `id` for `DELETE /api/links/:id` and the statistics routes.

### Redirect

| Method | Route    | Response                                                               |
| ------ | -------- | ---------------------------------------------------------------------- |
| `GET`  | `/:code` | `302` redirect to the original URL, or `404` if the code doesn't exist |

Every successful redirect stores a click with the visitor's IP and `User-Agent`.

### Statistics

| Method | Route                              | Response                                                                       |
| ------ | ---------------------------------- | ------------------------------------------------------------------------------ |
| `GET`  | `/api/statistics/:id/browsers` 🔒  | Visit count per browser, e.g. `{ "Chrome": 12, "Firefox": 3, "N/A": 1 }`       |
| `GET`  | `/api/statistics/:id/countries` 🔒 | Visit count per country, e.g. `{ "United States": 9, "Germany": 6, "N/A": 1 }` |

`N/A` counts visits whose browser or country couldn't be detected. Both routes return `404` if the link doesn't exist or belongs to another user.

### Example

Register, and save the refresh-token cookie to `cookies.txt`:

```bash
curl -i -c cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"Alice","email":"alice@example.com","password":"secret123"}' \
  http://localhost:3000/api/auth/register
```

Create a short link with the returned access token:

```bash
curl -H 'Authorization: Bearer <accessToken>' -H 'Content-Type: application/json' \
  -d '{"originalUrl":"https://nestjs.com"}' \
  http://localhost:3000/api/links
```

List your links:

```bash
curl -H 'Authorization: Bearer <accessToken>' http://localhost:3000/api/links
```

Get a new access token using the cookie:

```bash
curl -b cookies.txt -X POST http://localhost:3000/api/auth/refresh
```

## Scripts

| Command              | Description                |
| -------------------- | -------------------------- |
| `npm run start:dev`  | Start in watch mode        |
| `npm run build`      | Compile to `dist/`         |
| `npm run start:prod` | Run the compiled app       |
| `npm run lint`       | Lint with oxlint           |
| `npm run format`     | Format with Prettier       |
| `npm run test`       | Run unit tests with Vitest |
| `npm run test:e2e`   | Run end-to-end tests       |

## Known limitations

- Logout only clears the cookie. A refresh token that was copied before logout stays valid until it expires.
- The client IP is read from the `CF-Connecting-IP` and `X-Forwarded-For` headers when they are present, and any client can set these headers.
- There are no tests yet.

## License

UNLICENSED
