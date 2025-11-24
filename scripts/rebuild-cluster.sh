#!/usr/bin/env bash
set -e

echo "🚀 Rebuilding SkyDrop Local Cluster..."

# Delete existing cluster
k3d cluster delete skydrop || true

# Create new cluster with volume mounts
k3d cluster create --config infrastructure/local/k3d-config.yaml

# Import images
echo "📦 Importing images..."
k3d image import skydrop-api:local skydrop-web:local -c skydrop

# Switch context
kubectl config use-context k3d-skydrop

# Create namespace
kubectl create ns skydrop || true

# Create Secrets
echo "🔑 Creating secrets..."
kubectl apply -f infrastructure/local/secrets/plain-secrets.yaml -n skydrop
kubectl apply -f infrastructure/local/traefik/dashboard-auth-secret.yaml -n skydrop

# Create TLS Secret
if [ -f "infrastructure/local/certs/tls.crt" ]; then
  kubectl create secret tls skydrop-tls \
    --cert=infrastructure/local/certs/tls.crt \
    --key=infrastructure/local/certs/tls.key \
    -n skydrop --dry-run=client -o yaml | kubectl apply -f -
else
  echo "⚠️ TLS certs not found in infrastructure/local/certs/"
fi

# Deploy Infrastructure
echo "🏗️ Deploying infrastructure..."
kubectl apply -f infrastructure/local/postgres -n skydrop
kubectl apply -f infrastructure/local/traefik -n skydrop

# Deploy Applications (Prod & Dev)
echo "🚀 Deploying applications..."
kubectl apply -f infrastructure/local/api -n skydrop
kubectl apply -f infrastructure/local/web -n skydrop
kubectl apply -f infrastructure/local/ingress.yaml -n skydrop
kubectl apply -f infrastructure/local/ingress-dev.yaml -n skydrop

echo "✅ Cluster rebuilt! Waiting for pods..."
