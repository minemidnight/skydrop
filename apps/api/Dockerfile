# SkyDrop API Dockerfile

# -----------------------------------------------------------------------------
# Stage 1: Builder
# Use the 'deps' stage from the base image, which has all node_modules.
# -----------------------------------------------------------------------------
FROM skydrop-base-deps:latest AS builder
WORKDIR /app

# Copy the rest of the monorepo source code
COPY . .

# Build the API application using Turborepo
# This works because the 'deps' stage includes dev dependencies like TypeScript.
RUN npx turbo build --filter=@skydrop/api

# -----------------------------------------------------------------------------
# Stage 2: Runner
# Use the lean 'prod-base' for the final image.
# -----------------------------------------------------------------------------
FROM skydrop-base-prod:latest AS runner
WORKDIR /app

ENV PORT=47201

# Copy production dependencies from the 'deps' stage
COPY --from=builder /app/node_modules ./node_modules
# Prune development dependencies
RUN pnpm prune --prod

# Copy the built application from the 'builder' stage
COPY --from=builder --chown=skydrop:nodejs /app/apps/api/dist ./dist
COPY --from=builder --chown=skydrop:nodejs /app/apps/api/package.json ./package.json

USER skydrop

EXPOSE 47201

CMD ["node", "dist/index.js"]