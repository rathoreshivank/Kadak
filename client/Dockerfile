# --- Stage 1: Build the React + Vite static bundle ---
FROM node:24-alpine AS builder

WORKDIR /app

# Copy manifests first so Docker caches `npm ci` when only src/ changes
COPY package.json package-lock.json ./
RUN npm ci

# Copy client source and build production bundle into /app/dist
COPY . .

# Optional build-time override (leave empty when Nginx proxies /api)
ARG VITE_API_URL=""
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# --- Stage 2: Serve static files with lightweight Nginx ---
FROM nginx:stable-alpine

# Replace Nginx's default site config with our SPA + /api reverse-proxy config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy ONLY the compiled static output from Stage 1 (drops Node, Vite, and node_modules!)
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

# Verify Nginx is serving index.html
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:80/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
