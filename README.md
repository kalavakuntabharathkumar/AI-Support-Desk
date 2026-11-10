# AI-Assisted Support Desk Triage API

A junior-sized Express API for creating and managing support tickets. PostgreSQL stores tickets, Zod validates incoming data, and an optional OpenAI integration suggests a category and a first-draft reply.

## Setup

```bash
cp .env.example .env
npm install
docker compose up -d db
npm run dev
```

Set `OPENAI_API_KEY` in `.env` to enable `/tickets/:id/triage`. The API works without the key; only the triage endpoint needs it. Model output is treated as a suggestion and should be reviewed by a support agent before it is sent to a customer.

## Routes

- `POST /tickets` — create a ticket
- `GET /tickets` — list the latest 100 tickets
- `GET /tickets/:id` — get a ticket
- `PATCH /tickets/:id` — update status or category
- `DELETE /tickets/:id` — delete a ticket
- `GET /tickets/search?q=...` — PostgreSQL full-text search
- `POST /tickets/:id/triage` — suggest a category and reply
- `GET /health` — health check
- `GET /docs` — Swagger UI

## Tests and build

```bash
npm test
npm run build
```

The HTTP tests check validation and invalid IDs without requiring a database. Database-backed routes should also be exercised against a local PostgreSQL instance before deployment.

## Seed data

With the database running, `npm run seed` inserts 20,000 sample tickets. Run it once on a fresh database; it is intentionally a simple development seed script.
