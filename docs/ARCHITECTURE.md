# 🏗️ SkyDrop Infrastructure Architecture

## Overview

The SkyDrop infrastructure is designed as a modern, cloud-native solution built on Kubernetes with a
focus on developer experience, security, and cost-effectiveness. It supports both local development
(k3d) and production deployment (cloud-agnostic k3s).

## Design Principles

- **Zero Trust Security**: Only application services exposed externally
- **Cloud Agnostic**: Works on any Kubernetes provider
- **Developer Experience**: Simple TypeScript tooling, automatic SSL, hosts management
- **Cost Effective**: Lightweight, efficient resource usage
- **Extensible**: Modular design for easy additions

## Architecture Components

### Core Infrastructure

```
┌─────────────────────────────────────────────────────────────┐
│                        Internet                              │
│                     (HTTPS Only)                           │
└─────────────────────┬───────────────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────────────┐
│                   Traefik                                   │
│         • SSL Termination (Let's Encrypt)                  │
│         • Automatic Service Discovery                       │
│         • Security Headers & Middleware                     │
│         • Dashboard & Metrics                              │
└─────────┬─────────────────────┬─────────────────────┬───────┘
          │                     │                     │
    ┌─────▼─────┐         ┌─────▼─────┐         ┌─────▼─────┐
    │  Web App  │         │  API Server │         │  Grafana  │
    │(Vite+React)│         │  (Hono)   │         │(Optional) │
    │Static PWA │         │  Backend  │         │Monitoring │
    └───────────┘         └─────┬─────┘         └───────────┘
                                │
    ┌───────────────────────────▼───────────────────────────┐
    │                PostgreSQL                             │
    │             • StatefulSet with PVC                    │
    │             • Persistent Data Storage                 │
    │             • Automated Backups                       │
    │             • Internal Network Only                   │
    └───────────────────────────────────────────────────────┘
```

### Security Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Security Layers                         │
├─────────────────────────────────────────────────────────────┤
│ 1. Network Policies (Zero Trust)                           │
│    • Ingress traffic only through Traefik                  │
│    • Database isolated to cluster network                   │
│    • Pod-to-pod communication controlled                    │
├─────────────────────────────────────────────────────────────┤
│ 2. TLS/SSL Encryption                                      │
│    • mkcert for local development                          │
│    • Let's Encrypt for production                          │
│    • HSTS, secure headers                                  │
├─────────────────────────────────────────────────────────────┤
│ 3. Secrets Management                                      │
│    • 1Password Kubernetes Operator                         │
│    • No secrets in manifests                               │
│    • Automatic secret rotation                             │
├─────────────────────────────────────────────────────────────┤
│ 4. Container Security                                      │
│    • Non-root user execution                               │
│    • Read-only root filesystem where possible              │
│    • Security contexts and capabilities                     │
│    • Resource limits and requests                          │
└─────────────────────────────────────────────────────────────┘
```

## Component Details

### Traefik Load Balancer

**Why Traefik?**

- Modern, Kubernetes-native
- Automatic service discovery
- Built-in Let's Encrypt support
- Excellent dashboard and metrics
- Middleware system for security

**Features:**

- Automatic HTTPS redirect
- Security headers middleware
- Dashboard at `traefik.local.skydrop.zone`
- Prometheus metrics endpoint
- Automatic certificate management

### PostgreSQL Database

**Configuration:**

- PostgreSQL 16 Alpine (lightweight)
- StatefulSet for stable network identity
- Persistent Volume Claim (10GB local, configurable)
- Health checks and resource limits
- Security context (non-root user)

**Features:**

- Persistent data across pod restarts
- Automated health monitoring
- Resource-constrained for cost efficiency
- Internal-only network access

### Vite Frontend Application (`web`)

**Deployment:**

- Static assets built by Vite, served by a lightweight web server (e.g., Nginx).
- Multi-replica deployment (2 replicas locally) for high availability.
- Rolling update strategy for zero-downtime deployments.
- Health checks point to static assets (e.g., `index.html`).
- Resource limits and a read-only root filesystem for enhanced security.

**Features:**

- Blazing fast performance with Vite's optimized builds.
- Client-side routing and data fetching managed by React Router v7.
- Progressive Web App (PWA) capabilities for offline access and native-like experience.
- Decoupled from the backend, communicating via the Hono API.

### Hono API Server (`api`)

**Deployment:**

- High-performance server running on a minimal Node.js container.
- Designed for edge compatibility (e.g., Cloudflare Workers).
- Multi-replica deployment for scalability.
- Health checks for API readiness and liveness.

**Features:**

- Lightweight and fast API framework.
- Type-safe from end-to-end with Zod validation.
- Secure authentication using Lucia Auth.
- Direct, secure access to the PostgreSQL database via Prisma ORM.

## Network Architecture

### Local Development

```
Host: 127.0.0.1
├── app.local.skydrop.zone:443   → Traefik → Web App Service → Pod:47200 (Static)
├── admin.local.skydrop.zone:443 → Traefik → Web App Service → Pod:47200 (Static, client-routed)
├── api.local.skydrop.zone:443   → Traefik → API Service → Pod:47201 (Hono)
├── traefik.local.skydrop.zone:443 → Traefik Dashboard
└── postgres:5432 → Internal cluster network only
```

### Production Deployment

```
Load Balancer (Cloud Provider)
├── app.yourdomain.com:443 → Traefik → Web App Service
├── api.yourdomain.com:443 → Traefik → API Service
└── monitoring.yourdomain.com:443 → Grafana (optional)
```

## Storage Architecture

### Local Development (k3d)

- **Storage Class**: `local-path` (k3d default)
- **Volume**: Host-mounted directories
- **Backup**: Manual via kubectl/scripts

### Production

- **Storage Class**: Cloud provider (EBS, GCE Persistent Disk, etc.)
- **Volume**: Network-attached storage
- **Backup**: Automated snapshots + 1Password backup keys

## Monitoring & Observability (Optional)

### Metrics Stack

- **Prometheus**: Metrics collection
- **Grafana**: Visualization dashboard
- **AlertManager**: Alerting (production)

### Logging

- **Container logs**: kubectl logs / k9s
- **Application logs**: Structured JSON to stdout
- **Access logs**: Traefik access logs

## Development Workflow

### Local Setup

1. **Prerequisites**: Docker, k3d, kubectl, mkcert
2. **Initialization**: `pnpm run setup:local`
3. **Development**: Code → Build → Deploy → Test
4. **Debugging**: k9s, Headlamp, kubectl logs

### Production Deployment

1. **Infrastructure**: Kubernetes cluster setup
2. **Secrets**: 1Password vault configuration
3. **Deployment**: `pnpm run deploy:prod`
4. **Monitoring**: Grafana dashboards

## Scalability Considerations

### Horizontal Scaling

- **Application**: Increase replicas in deployment for both `web` and `api` services.
- **Database**: PostgreSQL read replicas (production).
- **Load Balancer**: Traefik auto-scales with traffic.

### Vertical Scaling

- **Resource Limits**: Configurable CPU/memory in Kubernetes manifests.
- **Storage**: Expandable persistent volumes.
- **Network**: Kubernetes service mesh ready.

## Cost Optimization

### Local Development

- **Resource Limits**: Minimal CPU/memory usage.
- **Single Node**: k3d efficiency.
- **Optional Components**: Monitoring disabled by default.

### Production

- **Right-sizing**: Appropriate resource allocation.
- **Auto-scaling**: HPA for demand-based scaling.
- **Storage Tiers**: Cost-effective storage classes.
- **Spot Instances**: Where appropriate.

## Disaster Recovery

### Backup Strategy

- **Database**: Regular PostgreSQL dumps.
- **Persistent Volumes**: Snapshot-based backups.
- **Configuration**: Git-based infrastructure as code.
- **Secrets**: 1Password secure vault.

### Recovery Procedures

- **Database**: Point-in-time recovery.
- **Application**: Rolling deployment from images.
- **Infrastructure**: Terraform/Kubernetes manifests.
- **Secrets**: 1Password operator restoration.

## Security Best Practices

### Network Security

- **Zero Trust**: No direct database access.
- **TLS Everywhere**: HTTPS-only communication.
- **Network Policies**: Restricted pod communication.
- **Firewall Rules**: Cloud provider firewalls.

### Container Security

- **Non-root Users**: All containers run as non-root.
- **Read-only Filesystems**: Where possible.
- **Minimal Images**: Alpine-based, security-scanned.
- **Resource Limits**: Prevention of resource exhaustion.

### Secrets Management

- **1Password Integration**: Centralized secret management.
- **No Plain Text**: No secrets in manifests or images.
- **Rotation**: Automated secret rotation.
- **Auditing**: Secret access logging.

## Future Enhancements

### Phase 2 Features

- **Service Mesh**: Istio for advanced traffic management.
- **GitOps**: ArgoCD for automated deployments.
- **Advanced Monitoring**: Distributed tracing.
- **Multi-cluster**: Production redundancy.

### Integration Options

- **CI/CD**: GitHub Actions integration.
- **External Secrets**: AWS Secrets Manager, Azure Key Vault.
- **Advanced Networking**: Calico network policies.
- **Backup Solutions**: Velero for cluster backups.

This architecture provides a solid foundation for both development and production workloads while
maintaining simplicity, security, and cost-effectiveness.
