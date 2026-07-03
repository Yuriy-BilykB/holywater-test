# Book Catalog API

A NestJS + GraphQL service for searching a book catalog, built for the HOLYWATER TECH back-end test task.

It exposes a single complex `search` query over a PostgreSQL catalog of books and authors, with case‑insensitive multi‑word matching, filters, pagination, Redis caching and rate limiting.

## Tech stack

| Concern | Choice |
| --- | --- |
| Framework | NestJS 11 |
| API | GraphQL (Apollo driver, **code‑first**) |
| Database | PostgreSQL 16 + TypeORM (migrations) |
| Cache | Redis 7 (ioredis) |
| Rate limiting | `@nestjs/throttler` (GraphQL‑aware guard) |
| Config / validation | `@nestjs/config` + **Zod** env validation |
| Tests | Jest (unit) + Supertest (e2e) |

> Built from scratch on top of the official `@nestjs/cli` scaffold (no third‑party boilerplate).

## Project structure

```
src/
  config/          # env validation (Zod) + typed config + per-feature config factories
    config.service.ts      # AppConfigService: env schema + typed getters
    config.module.ts       # global ConfigModule (loads .env, validates once at boot)
    typeorm.config.ts      # TypeORM async options
    graphql.config.ts      # Apollo / code-first options
    redis.config.ts        # ioredis client provider
    throttler.config.ts    # rate-limit options
  database/        # DatabaseModule, DataSource (CLI), migrations, seed
  redis/           # RedisModule + CacheService (JSON wrapper, graceful degradation)
  author/          # Author entity + module
  book/            # Book entity, genre enum + module
  search/          # SearchModule: the `search` query (resolver, service, DTOs, paginated models)
  common/          # shared app setup + GraphQL throttler guard
  main.ts
```

## Prerequisites

- Node.js 20+
- Docker (for PostgreSQL + Redis), or a local Postgres 16 / Redis 7

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Environment variables

Copy the example file and adjust if needed:

```bash
cp .env.example .env
```

| Variable | Default | Description |
| --- | --- | --- |
| `APP_ENV` | `development` | App environment (enables GraphQL playground in `development`). |
| `PORT` | `5001` | HTTP port. |
| `DATABASE_HOST` | `localhost` | PostgreSQL host. |
| `DATABASE_PORT` | `5432` | PostgreSQL port. |
| `DATABASE_USER` | `postgres` | PostgreSQL user. |
| `DATABASE_PASSWORD` | `postgres` | PostgreSQL password. |
| `DATABASE_NAME` | `book_catalog` | PostgreSQL database name. |
| `REDIS_HOST` | `localhost` | Redis host. |
| `REDIS_PORT` | `6379` | Redis port. |
| `SEARCH_CACHE_TTL` | `60` | Search cache TTL, seconds. |
| `THROTTLE_TTL` | `60000` | Rate‑limit window, milliseconds. |
| `THROTTLE_LIMIT` | `100` | Max requests per window per IP. |

Env vars are validated once at startup with Zod — the app fails fast with a clear message if anything is missing or malformed.

### 3. Start PostgreSQL + Redis (Docker)

```bash
docker compose up -d
```

This starts Postgres and Redis using the values from your `.env`. To stop: `docker compose down` (keep data) or `docker compose down -v` (wipe data).

> Prefer your own local Postgres/Redis? Just point the `DATABASE_*` / `REDIS_*` variables at them and skip this step.

### 4. Run migrations

```bash
npm run migration:run
```

Creates the `author` / `book` schema and the `pg_trgm` / `uuid-ossp` extensions. Migrations also run automatically on app boot.

### 5. Seed sample data (10 authors, 1000 books)

```bash
npm run seed
```

Idempotent — clears existing books/authors first, so it can be re‑run safely.

### 6. Run the app

```bash
npm run start:dev      # watch mode
# or
npm run build && npm run start:prod
```

GraphQL endpoint: **http://localhost:5001/graphql** (playground available in `development`).

## The `search` query

A single query searches **across all entities**. The result is **cross‑entity**: matched books and matched authors are returned in separate paginated buckets (per the task's `{ entity1, entity2, ... }` example).

- **`query`** — free text; case‑insensitive, partial, multi‑word. Each word must match (`ILIKE`, accelerated by pg_trgm GIN indexes):
  - **books** — by title, description, or author name;
  - **authors** — by name or bio.
- **`filters`** — optional `genre` and a `publicationYear` range (`publicationYearFrom` / `publicationYearTo`, inclusive). Applied to the **books** bucket only.
- **`page` / `limit`** — 1‑based pagination, applied to each bucket (`limit` max 100, default 20).

### Schema (excerpt)

```graphql
type Query {
  search(input: SearchInput!): SearchResult!
}

input SearchInput {
  query: String
  filters: SearchFiltersInput
  page: Int! = 1
  limit: Int! = 20
}

input SearchFiltersInput {
  genre: BookGenre
  publicationYearFrom: Int
  publicationYearTo: Int
}

type SearchResult {
  books: PaginatedBooks!
  authors: PaginatedAuthors!
}

type PaginatedBooks {
  items: [Book!]!
  total: Int!
  page: Int!
  limit: Int!
  totalPages: Int!
  hasNextPage: Boolean!
}

# PaginatedAuthors has the same shape with items: [Author!]!
```

### Example: query + filters + pagination

Request:

```graphql
query Search($input: SearchInput!) {
  search(input: $input) {
    books {
      total
      page
      totalPages
      hasNextPage
      items {
        title
        genre
        publicationYear
        author { name }
      }
    }
    authors {
      total
      items { name }
    }
  }
}
```

Variables (matches both a book bucket and an author bucket):

```json
{
  "input": {
    "query": "orwell",
    "page": 1,
    "limit": 2
  }
}
```

Response (sample data is random, so exact titles/counts will differ):

```json
{
  "data": {
    "search": {
      "books": {
        "total": 96,
        "page": 1,
        "totalPages": 48,
        "hasNextPage": true,
        "items": [
          {
            "title": "1984",
            "genre": "History",
            "publicationYear": 2002,
            "author": { "name": "George Orwell" }
          },
          {
            "title": "20,000 Leagues Under the Sea",
            "genre": "Poetry",
            "publicationYear": 1959,
            "author": { "name": "George Orwell" }
          }
        ]
      },
      "authors": {
        "total": 1,
        "items": [{ "name": "George Orwell" }]
      }
    }
  }
}
```

To narrow the books bucket, add filters — e.g. `"filters": { "genre": "Horror", "publicationYearFrom": 2000, "publicationYearTo": 2010 }`.

### Quick test with curl

```bash
curl -s http://localhost:5001/graphql \
  -H 'Content-Type: application/json' \
  -d '{"query":"query($i:SearchInput!){ search(input:$i){ books{ total items{ title author{ name } } } authors{ total items{ name } } } }","variables":{"i":{"query":"orwell","limit":2}}}'
```

## Caching

Search results are cached in Redis keyed by the normalized input (lowercased query + filters + pagination) for `SEARCH_CACHE_TTL` seconds. Cache failures degrade gracefully — if Redis is down, the API keeps serving from the database.

## Rate limiting

The GraphQL endpoint is rate limited globally via `@nestjs/throttler` and a GraphQL‑aware guard: `THROTTLE_LIMIT` requests per `THROTTLE_TTL` ms per IP (default 100/min). Exceeding it returns a `Too Many Requests` error.

## Testing

```bash
npm test           # unit tests
npm run test:e2e   # integration tests (real Postgres + Redis via the GraphQL endpoint)
npm run test:cov   # unit tests with a coverage report
```

- **Unit** — `SearchService` (matching, filters, pagination, caching logic) and `CacheService` (get/set, JSON handling, graceful degradation when Redis fails).
- **Integration (e2e)** — the `search` query end‑to‑end (cross‑entity results, filters, pagination, validation, Redis caching) and rate limiting (requests beyond the limit are blocked).

The e2e suite requires Postgres and Redis to be running (`docker compose up -d`). It inserts its own uniquely‑tagged data and cleans up afterwards, so it does not affect seeded data.

## Database commands

```bash
npm run migration:generate -- src/database/migrations/<Name>   # generate from entity changes
npm run migration:create   -- src/database/migrations/<Name>   # empty migration
npm run migration:run                                          # apply pending
npm run migration:revert                                       # revert last
npm run seed                                                   # populate sample data
```
