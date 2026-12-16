# Docker Infrastructure

Local container infrastructure managed via Docker Compose.

## Configured Services
- **PostgreSQL**: Accessible at `localhost:5432` with credentials from `.env`.
- **Redis**: Accessible at `localhost:6379`.

## Commands
```bash
# Local infrastructure commands
./scripts/docker.sh infra-up       # Start all services in the background
./scripts/docker.sh infra-down     # Stop all container services
./scripts/docker.sh postgres-up   # Start PostgreSQL container only
./scripts/docker.sh postgres-down # Stop PostgreSQL container only
./scripts/docker.sh redis-up      # Start Redis container only
./scripts/docker.sh redis-down    # Stop Redis container only
```

Docker Compose automatically loads root variables using `--env-file .env`.
