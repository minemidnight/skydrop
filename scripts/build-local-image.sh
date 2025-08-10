#!/bin/bash

# Build the SkyDrop app image for local development
set -e

echo "🔨 Building SkyDrop app image for local development..."

# Build the image and tag it for local use
docker build -f packages/web/Dockerfile -t skydrop-app:local .

# Import the image into k3d cluster
echo "📦 Importing image into k3d cluster..."
k3d image import skydrop-app:local -c skydrop

echo "✅ Local image built and imported successfully!"
echo "🚀 Image: skydrop-app:local"