# SkyDrop Web Dockerfile

# -----------------------------------------------------------------------------
# Stage 1: Builder
# Use the pre-built deps base image, which has all node_modules.
# -----------------------------------------------------------------------------
FROM skydrop-base-deps:latest AS builder
WORKDIR /app

# Copy the rest of the monorepo source code
COPY . .

# Build workspace dependencies first
RUN npx turbo build --filter=@skydrop/ui --filter=@skydrop/utils --filter=@skydrop/types

# Build the Web application using Turborepo.
# The output will be in 'apps/web/build'.
RUN npx turbo build --filter=@skydrop/web

# -----------------------------------------------------------------------------
# Stage 2: Runner
# Use the lean prod-base for the final image.
# -----------------------------------------------------------------------------
FROM skydrop-base-prod:latest AS runner
WORKDIR /app

ENV PORT=47200

# Copy everything from builder stage
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
COPY --from=builder /app/pnpm-lock.yaml ./

# Copy the built application from the 'builder' stage.
# Copy the built application from the 'builder' stage.
COPY --from=builder --chown=skydrop:nodejs /app/apps/web/dist ./dist
COPY --from=builder --chown=skydrop:nodejs /app/apps/web/public ./public
COPY --from=builder --chown=skydrop:nodejs /app/apps/web/package.json ./package.json

# Copy all workspace packages
COPY --from=builder --chown=skydrop:nodejs /app/packages ./packages

USER skydrop

EXPOSE 47200

# Serve the static files using 'serve'
CMD ["./node_modules/.pnpm/node_modules/.bin/serve", "-s", "dist", "-l", "47200"]