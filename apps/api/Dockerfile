# SkyDrop API Dockerfile
# Use the shared base for common layers
FROM skydrop-base-deps:latest AS deps

# Build the API
FROM deps AS builder
WORKDIR /app

# Copy source code
COPY apps/api ./apps/api
COPY packages ./packages

# Build the application using Turbo (dependencies will be built automatically)
RUN npx turbo build --filter=@skydrop/api

# Production image, copy all the files and run
FROM skydrop-base-prod:latest AS runner
WORKDIR /app

ENV PORT=47201

# Create the API-specific user
RUN adduser --system --uid 1001 hono

# Copy the built application
COPY --from=builder --chown=hono:nodejs /app/apps/api/dist ./dist
COPY --from=builder --chown=hono:nodejs /app/apps/api/package.json ./package.json
COPY --from=builder --chown=hono:nodejs /app/node_modules ./node_modules

USER hono

EXPOSE 47201

# Start the server
CMD ["node", "dist/index.js"]
