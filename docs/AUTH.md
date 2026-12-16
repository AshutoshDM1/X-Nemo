# Authentication Architecture (@packages/auth)

Type-safe authentication and session management powered by **Better Auth** with **Drizzle ORM**.

## Structure
```text
packages/auth/
├── src/
│   ├── index.ts        # Server auth instance: betterAuth({...})
│   └── origins.ts      # Allowed trusted CORS origins
└── package.json
```

## Server Mounting
Better Auth is mounted on the Express backend at `/api/auth/*`:
```typescript
import { auth } from '@packages/auth';
import { toNodeHandler } from 'better-auth/node';

app.all('/api/auth/*', toNodeHandler(auth));
```

## Database Schemas
Better Auth tables are declared in `packages/db/src/schema/auth.ts` and exported via `@packages/db`:
- `user`: User profiles and verification flags
- `session`: Active authenticated user sessions
- `account`: OAuth and credential login links
- `verification`: Email verification and password reset tokens
