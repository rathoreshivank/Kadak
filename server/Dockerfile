FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./

# Install production-only dependencies deterministically from package-lock.json
RUN npm ci --omit=dev

# Copy application source code (.env and node_modules are excluded by .dockerignore)
COPY --chown=node:node . .

# Run as the built-in non-root `node` user instead of root
USER node

# Document the port Express listens on
EXPOSE 5000

# Monitor DB-aware readiness via our Step 1 /health endpoint (uses Node 24's built-in fetch)
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 5000) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Exec form so Node is PID 1 and receives SIGTERM directly for Step 2 graceful shutdown
CMD ["node", "src/server.js"]
