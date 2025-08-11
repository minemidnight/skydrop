# Design Document

## Overview

The local development setup leverages the existing SkyDrop CLI and k3d cluster infrastructure. The CLI already handles cluster creation, SSL certificates, host file management, and Kubernetes deployments. We just need to ensure the web application runs properly in development mode.

## Architecture

### Existing Components (Already Built)

1. **SkyDrop CLI** - Handles `setup`, `status`, `reset` commands
2. **k3d Cluster** - Local Kubernetes cluster with PostgreSQL, Traefik, monitoring
3. **SSL Certificates** - mkcert generates local SSL certs
4. **Host File Management** - Automatic local domain setup
5. **Kubernetes Infrastructure** - All services deployed via manifests

### What Needs Work

1. **Web App Development Mode** - Next.js dev server configuration
2. **Port Configuration** - Ensure web app uses non-conflicting port
3. **Database Connection** - Web app connecting to cluster database
4. **Documentation** - Clear setup instructions

## Components and Interfaces

### Web Application Configuration

The web app needs to run on a custom port and connect to the cluster database:

```typescript
// next.config.ts - development configuration
const nextConfig = {
  // Use custom port to avoid conflicts
  // Database connection via environment variables
}
```

### Environment Variables

```bash
# Development environment
DATABASE_URL="postgresql://user:pass@postgres.skydrop.svc.cluster.local:5432/skydrop"
NEXTAUTH_URL="https://app.local.skydrop.zone"
NODE_ENV="development"
```

### Port Strategy

- **Web App**: Port 47200 (configurable via PORT env var)
- **Cluster Services**: Use existing k3d port mappings (80, 443, 8080)
- **Database**: Access via cluster service names, not localhost

## Implementation Approach

### Phase 1: Fix Current Issues
- Ensure `skydrop setup` works end-to-end
- Fix any broken Kubernetes manifests
- Verify database deployment and connectivity

### Phase 2: Web App Integration  
- Configure Next.js to use custom port
- Set up proper database connection
- Test hot reload and development workflow

### Phase 3: Documentation
- Create clear setup guide
- Document troubleshooting steps
- Add developer onboarding instructions

## Error Handling

- Use existing CLI error handling and status reporting
- Leverage `skydrop status` for health checks
- Use `skydrop reset` for cleanup when needed

## Testing Strategy

- Test full `skydrop setup` process
- Verify web app starts and connects to database
- Test development workflow (code changes, hot reload)
- Validate `skydrop reset` cleans up properly