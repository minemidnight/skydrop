# SkyDrop Web Dockerfile
# Use the shared base for common layers
FROM skydrop-base-deps:latest AS deps

# Build the web application
FROM deps AS builder
WORKDIR /app

# Copy source code
COPY apps/web ./apps/web
COPY packages ./packages

# Build the application using Turbo (dependencies will be built automatically)
RUN npx turbo build --filter=@skydrop/web

# Production image, copy all the files and run
FROM skydrop-base-prod:latest AS runner
WORKDIR /app

ENV PORT=47200

# Create the web-specific user
RUN adduser --system --uid 1001 remix

# Copy the built application
COPY --from=builder --chown=remix:nodejs /app/apps/web/public ./public
COPY --from=builder --chown=remix:nodejs /app/apps/web/package.json ./package.json
COPY --from=builder --chown=remix:nodejs /app/node_modules ./node_modules

USER remix

EXPOSE 47200

# Start the server
CMD ["node", "public/build/server/index.js"]
