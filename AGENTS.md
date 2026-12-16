# AGENTS.md — AI Agent & Assistant Guide for nemo

This document defines behavior rules, code conventions, and system architecture for AI agents (Cursor, Antigravity, Windsurf, Copilot, Codex, Claude) modifying this repository.

## Technology Stack
- **Package Manager**: pnpm (workspaces)
- **Backend Server**: express (node) in `apps/server`
- **Frontend Web**: Next.js (App Router) in `apps/web`
- **Database & ORM**: Drizzle ORM (postgresql - docker) in `packages/db`
- **Authentication**: Better Auth with Drizzle adapter in `@packages/auth`
- **Docker Infrastructure**: Compose services (PostgreSQL, Redis)
- **Linter**: biome
- **Formatter**: biome

## Workspace Structure
```text
nemo/
├── apps/
│   ├── server/             # Backend API service
│   └── web/                # Frontend application
├── packages/
│   ├── db/                 # Drizzle ORM client, schemas & migrations
│   ├── auth/               # Shared Better Auth server configuration (@packages/auth)
│   └── typescript/         # Shared TypeScript configs (@packages/typescript)
├── docker/                 # docker-compose.yml configuration
├── scripts/                # Helper scripts (docker.sh, docker.js)
└── package.json            # Root workspace orchestrator
```

## Key Commands
```bash
# Development
pnpm dev                # Start all applications concurrently
pnpm build              # Build all workspace applications and packages

# Code Quality
pnpm lint               # Run linter across all workspaces
pnpm format             # Format codebase files

# Docker Infrastructure (Runner script)
./scripts/docker.sh infra-up          # Start Docker infrastructure services
./scripts/docker.sh infra-down        # Stop Docker infrastructure services

# Database (Drizzle ORM)
pnpm --filter @packages/db db:push      # Push schema directly to database
pnpm --filter @packages/db db:studio    # Launch visual Drizzle Studio GUI
pnpm --filter @packages/db db:generate  # Generate migration SQL files
```

## Core Architecture & Conventions
1. **Environment Variables**:
   - Each app and package manages its own `.env`, `.env.example`, and `.env.production` files.
   - Read environment variables via standard `process.env` (or `import.meta.env` in Vite).
   - **Never provide fallback defaults** for required environment variables (e.g. `process.env.API_KEY || 'default'` is strictly prohibited).
   - **Always throw explicit runtime errors** immediately if a required variable is missing:
     ```typescript
     const apiKey = process.env.API_KEY;
     if (!apiKey) {
       throw new Error('Missing required environment variable: API_KEY');
     }
     ```
   - **Server vs Client**: Never expose server secrets to client-side code (`NEXT_PUBLIC_` / `VITE_` only for public variables).
2. **Database & Schema Rules**:
   - All Drizzle schemas are defined in `packages/db/src/schema/`.
   - Export tables and inferred types (`User`, `NewUser`) from `schema/index.ts`.
   - Run `pnpm --filter @packages/db db:push` during prototyping or `db:generate` for migration files.
3. **Backend API Endpoints**:
   - Root welcome/health: `GET /`
   - Healthcheck: `GET /health`
   - User resource: `GET /api/v1/user`
4. **TypeScript & Imports**:
   - Strict mode is enforced across all packages.
   - Monorepo packages use workspace dependencies (e.g. `@packages/db: "workspace:*"`).

## Agent Behavioral Rules
- **Preserve Monorepo Isolation**: Keep dependencies localized to their appropriate `apps/` or `packages/` workspace.
- **Never Break TypeScript Builds**: Run `pnpm lint` and ensure type-checking passes before proposing file modifications.
- **Preserve Documentation & Comments**: Retain existing docstrings, explanatory comments, and configuration flags.
- **Environment Variables**: Add new required variables to `.env.example` whenever adding a new environment variable.

For more details, refer to [`README.md`](./README.md).
