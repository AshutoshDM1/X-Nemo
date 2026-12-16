# Database Architecture (@packages/db)

The database layer uses **Drizzle ORM** with **PostgreSQL (docker)**.

## Structure
```text
packages/db/
├── src/
│   ├── schema/             # Drizzle table schemas and type definitions
│   │   └── index.ts
│   ├── client.ts           # Initialized Drizzle client instance
│   └── index.ts            # Public library exports
├── drizzle/                # Generated SQL migration files
└── drizzle.config.ts       # Drizzle Kit configuration
```

## Common Commands
```bash
pnpm --filter @packages/db db:push      # Push schema changes directly to the database
pnpm --filter @packages/db db:generate  # Generate migration SQL files in drizzle/
pnpm --filter @packages/db db:migrate   # Apply migration files
pnpm --filter @packages/db db:studio    # Open visual Drizzle Studio inspector
```

## Importing the Database Client
```typescript
import { db, users } from '@packages/db';

const allUsers = await db.select().from(users);
```
