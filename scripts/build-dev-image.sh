#!/bin/bash

# Build the SkyDrop app image for development with hot reload
set -e

echo "🔨 Building SkyDrop dev image with hot reload..."

# Build with verbose output and better caching
echo "📦 Building Docker dev image with cache optimization..."
DOCKER_BUILDKIT=1 docker build \
  --progress=plain \
  --build-arg BUILDKIT_INLINE_CACHE=1 \
  -f packages/web/Dockerfile.dev \
  -t skydrop-app:dev \
  .

# Import the image into k3d cluster
echo "📦 Importing dev image into k3d cluster..."
k3d image import skydrop-app:dev --cluster skydrop

echo "✅ Dev image built and imported successfully!"
echo "🚀 Image: skydrop-app:dev"
echo "💡 This image supports hot reload for development"