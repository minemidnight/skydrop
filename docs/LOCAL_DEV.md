# SkyDrop Local Development Environment

## Overview
This document describes the complete local development setup using k3d (Kubernetes in Docker).

## Architecture

### Production Stack
- **API**: Built Docker image (`skydrop-api:local`), runs on port 47201
- **Web**: Built Docker image (`skydrop-web:local`), runs on port 47200  
- **Postgres**: PostgreSQL 16 with persistent volume
- **Traefik**: Ingress controller with TLS termination

### Development Stack (Hot Reload)
- **API Dev**: `node:24-slim` + mounted source + `tsx watch`
- **Web Dev**: `node:24-slim` + mounted source + `vite dev`
- Both mount entire monorepo from `/Users/jsilva/github/skydrop` on host

## Access URLs

### Production (built images):
- Web: https://app.local.skydrop.zone:47281/
- API: https://api.local.skydrop.zone:47281/api/health
- Traefik Dashboard: https://traefik.local.skydrop.zone:47281/dashboard/

### Development (hot reload):
- Web Dev: http://app.local.skydrop.zone:47280/
- API Dev: http://api.local.skydrop.zone:47280/

## How It Works

### Volume Mounting
1. k3d cluster is created with volume mount in `infrastructure/local/k3d-config.yaml`:
   ```yaml
   volumes:
     - volume: /Users/jsilva/github/skydrop:/Users/jsilva/github/skydrop
       nodeFilters:
         - all
   ```
2. This mounts the host directory into k3d nodes (which are Docker containers)
3. Dev deployments use `hostPath` volumes to mount from the nodes into pods
4. workingDir is set to `/app/apps/{api|web}` so commands run in the right location

### Dev Container Startup
Each dev container runs:
```bash
corepack enable && pnpm install && pnpm run dev
```

Environment variables:
- `CI=true` - Prevents pnpm from prompting for TTY input
- `NODE_ENV=development` - Enables development mode
- `DATABASE_URL` - From `skydrop-secrets` Kubernetes secret

## Scripts

### `scripts/rebuild-cluster.sh`
Deletes and recreates the entire k3d cluster with volume mounts, then deploys all services.

Usage:
```bash
./scripts/rebuild-cluster.sh
```

### Manual Deployment
```bash
# Switch to k3d cluster context
kubectl config use-context k3d-skydrop

# Deploy infrastructure
kubectl apply -f infrastructure/local/postgres -n skydrop
kubectl apply -f infrastructure/local/traefik -n skydrop

# Deploy applications
kubectl apply -f infrastructure/local/api -n skydrop
kubectl apply -f infrastructure/local/web -n skydrop
kubectl apply -f infrastructure/local/ingress.yaml -n skydrop
kubectl apply -f infrastructure/local/ingress-dev.yaml -n skydrop
```

## Troubleshooting

### Dev pods crashing
Check logs:
```bash
kubectl logs -n skydrop --context k3d-skydrop -l app.kubernetes.io/instance=dev --tail=100
```

Common issues:
- `pnpm: command not found` → `corepack enable` not running
- `No package.json found` → `workingDir` not set correctly
- `Aborted removal of modules` → `CI=true` env var missing
- `esbuild` not found → Dependencies not installed yet

### Volume mount not working
Verify k3d has the volume:
```bash
k3d cluster list skydrop -o json | grep volumes
```

Check if source is accessible in pod:
```bash
kubectl exec -n skydrop --context k3d-skydrop <pod-name> -- ls -la /app/apps/api
```

### Web app not loading
1. Check pods are running: `kubectl get pods -n skydrop --context k3d-skydrop`
2. Check service: `kubectl get svc -n skydrop --context k3d-skydrop skydrop-web`
3. Check ingress: `kubectl get ingress -n skydrop --context k3d-skydrop`
4. Check Traefik logs: `kubectl logs -n skydrop --context k3d-skydrop -l app.kubernetes.io/name=traefik`

## Files Reference

### Dev Deployments
- `infrastructure/local/api/api-deployment-dev.yaml` - API hot reload deployment
- `infrastructure/local/api/api-service-dev.yaml` - API dev service
- `infrastructure/local/web/web-deployment-dev.yaml` - Web hot reload deployment
- `infrastructure/local/web/web-service-dev.yaml` - Web dev service

### Prod Deployments
- `infrastructure/local/api/api-deployment.yaml` - API production deployment  
- `infrastructure/local/web/web-deployment.yaml` - Web production deployment

### Ingress
- `infrastructure/local/ingress.yaml` - Production ingress (HTTPS on port 47281)
- `infrastructure/local/ingress-dev.yaml` - Dev ingress (HTTP on port 47280)

### Cluster Config
- `infrastructure/local/k3d-config.yaml` - k3d cluster configuration with volume mounts

## Key Changes Made

### Prisma v7 Migration
- Added `@prisma/adapter-pg` and `pg` dependencies to `packages/db`
- Updated `packages/db/src/index.ts` to use `PrismaPg` adapter
- Created connection pool and passed adapter to `PrismaClient` constructor

### React Router Migration
- Created `apps/web/app/router.tsx` with `createBrowserRouter` (Data Router pattern)
- Updated `apps/web/app/main.tsx` to use `RouterProvider`
- Fixed `useNavigation must be used within a data router` error

### Traefik Fixes
- Added missing RBAC permissions (`nodes`, `endpointslices`, Traefik CRDs)
- Added `--ping.entryPoint=dashboard` to fix liveness probes
- Updated middleware references to include namespace prefix (`skydrop-`)
- Created `skydrop-tls` secret from mkcert-generated certificates

### API Deployment
- Changed `NODE_ENV` from `development` to `production` 
- Avoided `pino-pretty` crash by using JSON logs in production mode

## Next Steps

1. ✅ Wait for dev containers to finish `pnpm install`
2. ✅ Verify dev servers are running (`tsx watch`, `vite dev`)
3. ✅ Test hot reload by making a code change
4. ✅ Fix web app routing issue if it persists
5. ✅ Document the complete workflow in README
