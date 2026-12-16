# @packages/db
Shared database layer powered by **Drizzle ORM (PostgreSQL (Docker))**.
## Available Scripts
- `pnpm docker:db` â€” Start local PostgreSQL Docker container (run from workspace root).
- `pnpm docker:down` â€” Stop Docker infrastructure (run from workspace root).
- `pnpm db:generate` â€” Generate SQL migrations based on schema changes.
- `pnpm db:push` â€” Push schema directly to the database without generating migrations.
- `pnpm db:migrate` â€” Apply generated migrations to the database.
- `pnpm db:seed` â€” Seed starter database records.
- `pnpm db:studio` â€” Open Drizzle Studio visual browser for inspecting and editing data.
- `pnpm db:check` â€” Check migration history and verify consistency.