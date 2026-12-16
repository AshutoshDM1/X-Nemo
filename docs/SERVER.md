# Backend Server (apps/server)

High-performance backend API built with **express** on the **node** runtime.

## Standard Endpoints
| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Service welcome message and status verification |
| `GET` | `/health` | Uptime and health check endpoint for monitoring |
| `GET` | `/api/v1/user` | User endpoint (queries `@packages/db` or returns sample user) |

## Running Locally
```bash
pnpm --filter server dev     # Start development server with hot-reload
pnpm --filter server build   # Build distribution bundle
pnpm --filter server start   # Run production bundle
```
