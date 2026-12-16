# Architecture Overview — nemo

This document outlines the high-level architecture and workspace structure of this monorepo.

## Workspace Strategy
This project uses **pnpm workspaces** to orchestrate applications and shared libraries within a single repository:

- **`apps/`**: Consumer applications and deployable services.
  - **`server`**: Backend API built with express (node), including Drizzle ORM (`src/db`) and Better Auth (`src/auth`).
  - **`web`**: Frontend user interface built with Next.js.
- **`packages/`**: Shared internal libraries consumed across applications.
  - **`@packages/typescript`**: Shared `tsconfig.json` base presets ensuring uniform compilation.
- **`docker/`**: Container configurations for local databases and caching infrastructure.
- **`scripts/`**: Container helper scripts (`docker.sh`, `docker.js`).

## Dependency Flow
```text
apps/server -> @packages/typescript
```

Internal workspace dependencies are linked using pnpm workspace protocols (`workspace:*`).
