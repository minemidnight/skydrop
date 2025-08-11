FROM node:24-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copy monorepo files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/tsconfig ./packages/tsconfig/
COPY packages/eslint-config ./packages/eslint-config/
COPY docs/package.json ./docs/

RUN corepack enable pnpm && pnpm install --frozen-lockfile

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages ./packages/
COPY docs/ ./docs/

RUN corepack enable pnpm && cd docs && pnpm run build

# Production image, copy all the files and run next
FROM nginx:alpine AS runner

# Copy static files
COPY --from=builder /app/docs/out /usr/share/nginx/html

# Create nginx config for SPA
RUN echo 'server { \
    listen 47200; \
    server_name localhost; \
    root /usr/share/nginx/html; \
    index index.html; \
    location / { \
        try_files $uri $uri/ /index.html; \
    } \
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ { \
        expires 1y; \
        add_header Cache-Control "public, immutable"; \
    } \
}' > /etc/nginx/conf.d/default.conf

EXPOSE 47200

CMD ["nginx", "-g", "daemon off;"]