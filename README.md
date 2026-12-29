# Event Portal

An event management portal. Users add events with photos and a publish time, and each event goes public by itself at that moment, shown to everyone in their own time zone. Admins manage every event and the category tree.

**Stack:** Node.js 24, Express 5, TypeScript, PostgreSQL 17, Prisma, Socket.IO, React 19, Tailwind CSS 4

**Live copy:** <https://event-portal-t5s0.onrender.com>. It sleeps when nobody uses it, so the first visit can take about a minute. Use the demo logins below.

## Run it with Docker

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/), running. In this folder:

```sh
docker compose up --build
```

Open <http://localhost:4000> once the log says `Event Portal is listening`. The first start takes a few minutes. It creates the database tables and adds demo users, categories, events and photos.

| Username | Password     | Role  | Time zone     |
| -------- | ------------ | ----- | ------------- |
| `admin`  | `Demo@12345` | Admin | Asia/Kolkata  |
| `priya`  | `Demo@12345` | User  | Asia/Kolkata  |
| `james`  | `Demo@12345` | User  | Europe/London |

- **Stop:** `Ctrl+C`, then `docker compose down`. Your data is kept.
- **Start again with fresh demo data:** `docker compose down -v`, then the command above. This deletes everything you added.
- **Port 4000 or 5433 is taken:** put `APP_PORT=4001` or `DB_PORT=5434` in a file named `.env` in this folder.

## Run it without Docker

You need [Node.js 24](https://nodejs.org/) or later and PostgreSQL 15 or later.

1. Create an empty database named `event_portal`.
2. Copy `.env.example` to `.env`, and set `DATABASE_URL` to your own user, password and port, such as `postgresql://postgres:secret@localhost:5432/event_portal`.
3. Install, prepare the database, build and start:

```sh
npm install
npm run db:setup
npm run build
npm start
```

Open <http://localhost:4000>.

To use Docker for the database only, skip steps 1 and 2 except for copying `.env.example`, and run `npm run db:up` before step 3.

### Use the database file instead of the setup script

[database/event_portal.sql](database/event_portal.sql) holds the tables and the demo data. Load it into an **empty** database in place of `npm run db:setup`, then copy the photos it refers to:

```sh
psql "postgresql://postgres:secret@localhost:5432/event_portal" -f database/event_portal.sql
mkdir -p apps/api/uploads
cp database/photos/* apps/api/uploads/
```

In Windows PowerShell, replace the last two lines with:

```powershell
New-Item -ItemType Directory -Force apps/api/uploads
Copy-Item database/photos/* apps/api/uploads/
```

Then run `npm install`, `npm run build` and `npm start`.

## See the main features

### Logged out by another browser

1. Log in as `priya` in Safari, or any browser.
2. Log in as `priya` in Chrome, or any other browser. A private window works too.
3. The first browser is logged out at once, without a reload, and says why.
4. Log in again in the first browser. Now the second one is logged out.

### An event that publishes itself

1. As `priya`, add an event with a publish time two minutes from now.
2. It waits under **My events** with a countdown. In another browser, `james` cannot see it, even with its address.
3. When the countdown ends, the event is public. `james` sees the same moment in London time.

### Admin

Log in as `admin` and open **Admin**.

- Filter events by published, not published or trash, and search by title or username.
- Move an event to the trash and restore it, or delete it permanently after a second confirmation.
- Add categories inside any category.

## API

All routes start with `/api/v1`. Import [docs/event-portal.postman_collection.json](docs/event-portal.postman_collection.json) into Postman and run it from top to bottom. It covers every route, and each request checks its own result.

| Method | Route                                         | Who    | What it does                                                     |
| ------ | --------------------------------------------- | ------ | ---------------------------------------------------------------- |
| GET    | `/health`                                     | Anyone | Is the API connected to its database?                            |
| POST   | `/auth/login`                                 | Anyone | Log in with `username` and `password`                            |
| POST   | `/auth/logout`                                | Anyone | Log out                                                          |
| GET    | `/auth/me`                                    | User   | The current user                                                 |
| PATCH  | `/users/me/timezone`                          | User   | Change the time zone, such as `Asia/Kolkata`                     |
| GET    | `/categories`                                 | User   | The category tree                                                |
| GET    | `/events?page&limit`                          | User   | Published events                                                 |
| GET    | `/events/mine?status`                         | User   | The user's own events                                            |
| GET    | `/events/:id`                                 | User   | One published event, or one of the user's own                    |
| POST   | `/events`                                     | User   | Add an event with photos (multipart form)                        |
| DELETE | `/events/:id`                                 | User   | Move the user's own event to the trash                           |
| GET    | `/admin/events?status&q&page&limit`           | Admin  | Every event. `status` is `published`, `unpublished` or `deleted` |
| GET    | `/admin/events/:id`                           | Admin  | Any event                                                        |
| DELETE | `/admin/events/:id?mode=temporary\|permanent` | Admin  | Move an event to the trash, or remove it and its photos for good |
| POST   | `/admin/events/:id/restore`                   | Admin  | Take an event out of the trash                                   |
| POST   | `/admin/categories`                           | Admin  | Add a category, inside another one if `parentId` is given        |

Every error has the same shape. `fields` is there when the input is wrong:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the highlighted fields",
    "fields": { "title": ["Enter a title"] }
  }
}
```

## How it is built

```
apps/api            Express API, and the server for the built web app
  prisma/           Database schema, migrations and demo data
  src/modules/      auth, events, categories, users, admin, health
  src/middleware/   Login check, validation, uploads, rate limit, errors
  src/realtime/     Socket.IO messages
  src/storage/      Photo processing and files
apps/web            React app
e2e                 Browser tests
database            SQL file and its photos
docs                Postman collection
```

A request passes through **route → middleware → controller → service → repository**. Controllers handle HTTP, services hold the rules, and repositories hold the queries.

- **Publishing:** an event is published when `publish_at` is in the past. Nothing stores a status and no job has to run, so an event can never go public late.
- **Time zones:** a publish time is entered on the user's own clock, stored as one exact moment, and shown in each viewer's zone. Times that daylight saving skips are refused.
- **One login at a time:** logging in ends the previous session and starts a new one in a single transaction that locks the user's row. A unique index also guarantees one active session per user. Socket.IO tells the old browser at once, and every request checks the session too, so the rule holds even if that message is lost.
- **Why sessions and not JWT:** a login must be able to end another one immediately. The cookie is HttpOnly, and only a hash of its token is stored.
- **Categories:** each row points to its parent, to any depth. One query loads them all and the tree is built in memory.
- **Photos:** each file is decoded and saved again as WebP. This refuses files that only claim to be images, and removes hidden data such as GPS positions.
- **Login limits:** 5 failures per username and 20 per IP address in 15 minutes.

## Assumptions

- Any user can add events, and they need no approval. Accounts are created by the setup script, so there is no sign-up page.
- "List of all events" shows published events that are not deleted. Waiting events are visible to their owner and to admins only.
- Users can delete their own events, which moves them to the trash. Only admins can restore or permanently delete.
- Events are not edited after they are added, and categories can be added and viewed but not renamed or deleted, because the task does not ask for either.
- An event has 1 to 10 photos (JPEG, PNG or WebP, up to 5 MB each).
- Anyone who has a photo's address can open it. The addresses are random and cannot be guessed.

## Put it online for free

The site runs as one Docker service on [Render](https://render.com), with its data and photos in a [Neon](https://neon.com) PostgreSQL database. [render.yaml](render.yaml) holds the settings.

1. **Neon:** create a project in Singapore and copy its direct connection string (turn off connection pooling).
2. **This computer:** copy `.env.online.example` to `.env.online`, paste the connection string, then run `npm install` and `npm run online:setup`. This creates the tables and demo data.
3. **Render:** choose **New > Blueprint**, pick this repository, and paste the same connection string when asked for `DATABASE_URL`.

`npm run online:reset` deletes everything online and brings back the original demo data. On the free plan the site sleeps after 15 minutes without visitors, and the next visit takes about a minute.

## Development

```sh
cp .env.example .env
npm install
npm run db:up        # PostgreSQL in Docker
npm run db:setup     # tables and demo data
npm run dev          # web on http://localhost:5173, API on port 4000
```

| Command                             | What it does                                          |
| ----------------------------------- | ----------------------------------------------------- |
| `npm test`                          | API tests, on a separate test database                |
| `npm run test:e2e`                  | Browser tests in Chromium and WebKit, Safari's engine |
| `npm run lint`, `npm run typecheck` | ESLint and TypeScript                                 |
| `npm run format`                    | Prettier                                              |

Before the first browser test, run `npx playwright install chromium webkit`.

## Known limits

- `npm audit` reports high severity issues in packages used by the Prisma command line tool. It only runs migrations and never handles web requests. The fix it suggests needs a different major version of Prisma.
- Photos are kept in a folder, or in the database when `PHOTO_STORAGE=database`. A large site would use a service such as S3, behind the interface in `apps/api/src/storage/storage.ts`.
- Login limits and live messages are kept in one server's memory. Running several servers would need a shared store such as Redis.
- On Windows, Node.js 24.15 sometimes crashed while running the API tests. Other versions did not. If it happens, run them again or update Node.js.
- On Windows, npm scripts fail if the path to this folder contains `&`.

## Photo credits

Every demo photo is in the public domain (CC0). Photographers and sources are listed in [CREDITS.md](apps/api/prisma/seed-photos/CREDITS.md).
