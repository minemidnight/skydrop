# 🚀 SkyDrop Deployment Guide

## Quick Start (Local Development)

```bash
# 1. Install dependencies from the monorepo root
pnpm install

# 2. Generate local .env file from 1Password (optional)
pnpm env:generate dev

# 3. Run the complete local setup using the CLI
pnpm --filter @skydrop/cli run setup

# 4. Access your applications
open https://app.local.skydrop.zone:47281
```

## Prerequisites

### Local Development

- **Docker**: Container runtime
- **k3d**: Lightweight Kubernetes
- **kubectl**: Kubernetes CLI
- **mkcert**: For local SSL certificates
- **Node.js 22+**: For tooling
- **pnpm**: Package manager

_Note: The `skydrop setup` command will attempt to guide you through installing missing
prerequisites._

### Production Deployment

- **Kubernetes Cluster**: k3s, EKS, GKE, AKS, etc.
- **kubectl**: Configured for your cluster
- **1Password CLI**: For secrets management

## Local Development Setup

The `setup` command in the SkyDrop CLI handles the entire local deployment process.

```bash
# From the monorepo root
pnpm --filter @skydrop/cli run setup
```

**What `setup` does:**

1.  ✅ Checks for prerequisites (Docker, k3d, kubectl, mkcert).
2.  ✅ Creates a k3d cluster with an optimized configuration.
3.  ✅ Generates local SSL certificates with mkcert and installs the root CA.
4.  ✅ Updates your hosts file automatically (supports `/etc/hosts` and the Windows hosts path; may require sudo or Administrator privileges).
5.  ✅ Deploys PostgreSQL, the Web App, and the API Server.
6.  ✅ Configures Traefik for ingress with SSL termination.

## Development Workflow

```bash
# Make changes to your application code
# ...

# Rebuild and deploy the updated container images
pnpm --filter @skydrop/cli run deploy
```

## Production Deployment

### Step 1: Build and Push Images

```bash
# From the monorepo root
tsx infrastructure/scripts/build-images.ts prod --registry <your-registry> --push
```

### Step 2: Secrets Setup

The production environment is designed to use the **1Password Kubernetes Operator**.

1.  Install the operator in your cluster.
2.  Apply the `OnePasswordItem` manifests located in `infrastructure/production/secrets/`.

### Step 3: Deploy Manifests

Use Kustomize to apply the production configuration.

```bash
kubectl apply -k infrastructure/production/
```

### Step 4: Configure DNS

Point your domains (`app.yourdomain.com`, `api.yourdomain.com`) to the external IP address of your
cluster's load balancer.
