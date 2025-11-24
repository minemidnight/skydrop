# SkyDrop API Dockerfile

# -----------------------------------------------------------------------------
# Stage 1: Builder
# Use the pre-built deps base image, which has all node_modules.
# -----------------------------------------------------------------------------
FROM skydrop-base-deps:latest AS builder
WORKDIR /app

# Copy the rest of the monorepo source code
COPY . .

# Build workspace dependencies first
RUN npx turbo build --filter=@skydrop/db --filter=@skydrop/shared --filter=@skydrop/types

# Build the API application using Turborepo
# This works because the 'deps' stage includes dev dependencies like TypeScript.
RUN npx turbo build --filter=@skydrop/api

# -----------------------------------------------------------------------------
# Stage 2: Runner
# Use the lean prod-base for the final image.
# -----------------------------------------------------------------------------
FROM skydrop-base-prod:latest AS runner
WORKDIR /app

ENV PORT=47201

# Copy everything from builder stage
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
COPY --from=builder /app/pnpm-lock.yaml ./
COPY --from=builder /app/pnpm-workspace.yaml ./

# Copy all workspace packages
COPY --from=builder --chown=skydrop:nodejs /app/packages ./packages
COPY --from=builder --chown=skydrop:nodejs /app/apps/api/package.json ./apps/api/package.json

RUN pnpm install --prod

# Copy the built application from the 'builder' stage
COPY --from=builder --chown=skydrop:nodejs /app/apps/api/dist ./apps/api/dist





EXPOSE 47201

CMD ["node", "apps/api/dist/index.js"]