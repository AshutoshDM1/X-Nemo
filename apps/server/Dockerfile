# Production Dockerfile for Express (Node.js runtime)
FROM node:22-alpine

# Install pnpm for monorepo resolution
RUN npm install -g pnpm

WORKDIR /app

# Copy root monorepo manifests
COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml* ./
COPY apps/server/package.json ./apps/server/
COPY packages/ ./packages/

# Install dependencies
RUN pnpm install --frozen-lockfile || pnpm install

# Copy server source code
COPY apps/server/ ./apps/server/

WORKDIR /app/apps/server

# Build bundle with tsdown
ENV SKIP_ENV_VALIDATION=true
RUN pnpm build

EXPOSE 4000

CMD ["node", "dist/index.mjs"]
