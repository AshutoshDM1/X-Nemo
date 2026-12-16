# Architecture Overview — nemo

This document outlines the high-level architecture and workspace structure of this monorepo.

## Workspace Strategy
This project uses **pnpm workspaces** to orchestrate applications and shared libraries within a single repository:

- **`apps/`**: Consumer applications and deployable services.
  - **`server`**: Backend API built with express (node).
  - **`web`**: Frontend user interface built with Next.js.
- **`packages/`**: Shared internal libraries consumed across applications.
  - **`@packages/db`**: Centralized database schemas, migrations, and Drizzle ORM client.
  - **`@packages/auth`**: Centralized Better Auth server instance and configuration.
  - **`@packages/typescript`**: Shared `tsconfig.json` base presets ensuring uniform compilation.
- **`docker/`**: Container configurations for local databases and caching infrastructure.
- **`scripts/`**: Container helper scripts (`docker.sh`, `docker.js`).

## Dependency Flow
```text
apps/server -> @packages/db
```

Internal workspace dependencies are linked using pnpm workspace protocols (`workspace:*`).
