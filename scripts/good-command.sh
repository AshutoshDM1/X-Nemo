# Remove root, apps, and packages node_modules
pnpm dlx rimraf node_modules apps/*/node_modules packages/*/node_modules

# Build server in production mode
pnpm --filter server run build

# Start the server using pm2 using node runtime in production mode
pm2 start dist/index.js --name "nemo-server"

# Start the server using pm2 using bun runtime in production mode
pm2 start dist/index.js --name "nemo-server" --interpreter "$(pnpm exec which bun)" --cwd "$PWD"
