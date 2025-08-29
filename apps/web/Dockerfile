# SkyDrop Web Dockerfile

# -----------------------------------------------------------------------------
# Stage 1: Builder
# Use the 'deps' stage from the base image, which has all node_modules.
# -----------------------------------------------------------------------------
FROM skydrop-base-deps:latest AS builder
WORKDIR /app

# Copy the rest of the monorepo source code
COPY . .

# Build the Web application using Turborepo.
# The output will be in 'apps/web/build'.
RUN npx turbo build --filter=@skydrop/web

# -----------------------------------------------------------------------------
# Stage 2: Runner
# Use the lean 'prod-base' for the final image.
# -----------------------------------------------------------------------------
FROM skydrop-base-prod:latest AS runner
WORKDIR /app

ENV PORT=47200

# Copy production dependencies from the 'deps' stage and prune dev dependencies
COPY --from=builder /app/node_modules ./node_modules
RUN pnpm prune --prod

# Copy the built application from the 'builder' stage.
# The output of 'react-router build' is a 'build' directory.
COPY --from=builder --chown=skydrop:nodejs /app/apps/web/build ./build
COPY --from=builder --chown=skydrop:nodejs /app/apps/web/public ./public
COPY --from=builder --chown=skydrop:nodejs /app/apps/web/package.json ./package.json

USER skydrop

EXPOSE 47200

# The React Router server is the entrypoint for the web app.
# The path is relative to the WORKDIR.
CMD ["node", "build/server/index.js"]