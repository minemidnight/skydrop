# 🚀 SkyDrop Infrastructure

Modern Kubernetes infrastructure with TypeScript tooling for local development and production
deployment.

## Quick Start

```bash
# Install dependencies
cd infrastructure && npm install

# Setup local development environment
npm run setup:local

# Deploy to local cluster
npm run deploy:local

# Access applications
open https://app.local.skydrop.dev
open https://admin.local.skydrop.dev
```

## Architecture

- **Kubernetes**: k3d (local) / k3s (production)
- **Load Balancer**: Traefik with automatic SSL
- **Database**: PostgreSQL StatefulSet
- **Secrets**: 1Password Kubernetes Operator
- **Monitoring**: Optional Prometheus + Grafana

## Domain Mappings

- `app.local.skydrop.dev` → Main application
- `admin.local.skydrop.dev` → Admin interface
- `traefik.local.skydrop.dev` → Traefik dashboard
- `grafana.local.skydrop.dev` → Monitoring (optional)

## Scripts

- `npm run setup:local` - Complete local environment setup
- `npm run cluster:start` - Start k3d cluster
- `npm run cluster:stop` - Stop k3d cluster
- `npm run deploy:local` - Deploy to local cluster
- `npm run deploy:prod` - Deploy to production
- `npm run logs` - View application logs
- `npm run cleanup` - Clean up resources

## Zero Trust Security

- Only application services exposed externally
- Database accessible only within cluster
- Network policies enforce isolation
- 1Password manages all secrets securely

## Production Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for production deployment guide.
