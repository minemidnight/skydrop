#!/bin/bash

# Build the SkyDrop app image for local development
set -e

echo "🔨 Building SkyDrop app image for local development..."

# Build with verbose output and better caching
echo "📦 Building Docker image with cache optimization..."
DOCKER_BUILDKIT=1 docker build \
  --progress=plain \
  --build-arg BUILDKIT_INLINE_CACHE=1 \
  -f packages/web/Dockerfile \
  -t skydrop-app:local \
  .

# Import the image into k3d cluster
echo "📦 Importing image into k3d cluster..."
k3d image import skydrop-app:local --cluster skydrop

echo "✅ Local image built and imported successfully!"
echo "🚀 Image: skydrop-app:local"