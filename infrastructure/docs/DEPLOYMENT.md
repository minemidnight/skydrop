# 🚀 SkyDrop Deployment Guide

## Quick Start (Local Development)

```bash
# 1. Navigate to infrastructure directory
cd infrastructure

# 2. Install dependencies
pnpm install

# 3. Complete local setup (installs k3d, generates certs, deploys everything)
pnpm run setup:local

# 4. Access your applications
open https://app.local.skydrop.zone:47281
open https://admin.local.skydrop.zone:47281
open https://traefik.local.skydrop.zone:47281
```

## Prerequisites

### Local Development

- **Docker**: Container runtime
- **k3d**: Lightweight Kubernetes (installed by setup script)
- **kubectl**: Kubernetes CLI (installed by setup script)
- **mkcert**: Local SSL certificates (installed by setup script)
- **Node.js 20+**: For infrastructure tooling
- **pnpm**: Package manager

### Production Deployment

- **Kubernetes Cluster**: k3s, EKS, GKE, AKS, or DigitalOcean Kubernetes
- **kubectl**: Configured for your cluster
- **helm**: Package manager for Kubernetes
- **1Password CLI**: For secrets management

## Installation Commands

### macOS

```bash
# Homebrew
brew install docker kubectl k3d mkcert

# Enable Docker
open -a Docker

# Verify installations
docker --version
kubectl version --client
k3d version
mkcert -version
```

### Linux (Ubuntu/Debian)

```bash
# Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
newgrp docker

# k3d
curl -s https://raw.githubusercontent.com/k3d-io/k3d/main/install.sh | bash

# kubectl
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl

# mkcert
wget -O mkcert https://github.com/FiloSottile/mkcert/releases/latest/download/mkcert-v1.4.4-linux-amd64
chmod +x mkcert
sudo mv mkcert /usr/local/bin/
```

### Windows (PowerShell as Administrator)

```powershell
# Chocolatey
choco install docker-desktop kubernetes-cli k3d mkcert

# Verify installations
docker --version
kubectl version --client
k3d version
mkcert -version
```

## Local Development Setup

### Step 1: Infrastructure Setup

```bash
cd infrastructure

# Install TypeScript tooling
pnpm install

# Run complete setup (this does everything)
pnpm run setup:local
```

**What `setup:local` does:**

1. ✅ Checks prerequisites (installs missing tools)
2. ✅ Creates k3d cluster with optimized configuration
3. ✅ Generates SSL certificates with mkcert
4. ✅ Updates /etc/hosts file automatically
5. ✅ Deploys PostgreSQL StatefulSet
6. ✅ Deploys Next.js application
7. ✅ Configures Traefik with SSL termination
8. ✅ Sets up ingress routing

### Step 2: Verify Deployment

```bash
# Check cluster status
pnpm run status

# View logs
pnpm run logs

# Access applications
curl -k https://app.local.skydrop.zone:47281
curl -k https://traefik.local.skydrop.zone:47281
```

### Step 3: Development Workflow

```bash
# Make changes to your Next.js app
cd ..  # Back to main project
npm run build

# Rebuild and deploy updated image
cd infrastructure
pnpm run deploy:local
```

## Manual Setup (Step by Step)

If you prefer to understand each step:

### 1. Create k3d Cluster

```bash
# Create cluster with custom configuration
pnpm run cluster:start

# Verify cluster is running
kubectl get nodes
kubectl get pods --all-namespaces
```

### 2. Generate SSL Certificates

```bash
# Generate local SSL certificates
pnpm run certs:generate

# Install root CA in system trust store
pnpm run certs:install

# Check certificate status
pnpm run certs:status
```

### 3. Update Hosts File

```bash
# Add domain mappings to /etc/hosts
pnpm run hosts:update

# Verify hosts are configured
pnpm run hosts:check
```

### 4. Deploy Applications

```bash
# Deploy all manifests
kubectl apply -f local/namespace.yaml
kubectl apply -f local/postgres/
kubectl apply -f local/app/
kubectl apply -f local/traefik/
kubectl apply -f local/ingress.yaml

# Wait for deployments
kubectl wait --for=condition=ready pod -l app.kubernetes.io/name=postgresql -n skydrop --timeout=300s
kubectl wait --for=condition=ready pod -l app.kubernetes.io/name=skydrop-app -n skydrop --timeout=300s
```

## Production Deployment

### Prerequisites

1. **Kubernetes Cluster**: Any managed or self-hosted cluster
2. **Domain Names**: Pointed to your cluster load balancer
3. **1Password Account**: For secrets management
4. **SSL Certificates**: Let's Encrypt or custom CA

### Step 1: Cluster Preparation

```bash
# Set up cluster (example for DigitalOcean)
doctl kubernetes cluster create skydrop-prod \
  --node-pool "name=worker-pool;size=s-2vcpu-2gb;count=3;auto-scale=true;min-nodes=1;max-nodes=5"

# Configure kubectl context
doctl kubernetes cluster kubeconfig save skydrop-prod
```

### Step 2: Secrets Setup

```bash
# Install 1Password operator
kubectl apply -f production/secrets/onepassword-operator.yaml

# Create secret references
kubectl apply -f production/secrets/
```

### Step 3: Deploy Infrastructure

```bash
# Deploy production manifests
pnpm run deploy:prod

# Or manually
kubectl apply -k production/overlays/production/
```

### Step 4: Configure DNS

Point your domains to the cluster load balancer:

```
app.yourdomain.com → LoadBalancer External IP
admin.yourdomain.com → LoadBalancer External IP
```

### Step 5: Verify Production Deployment

```bash
# Check all resources
kubectl get all -n skydrop

# Check certificates
kubectl get certificates -n skydrop

# Check ingress
kubectl get ingress -n skydrop
```

## Configuration

### Environment Variables

```bash
# Local development (.env.local)
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/skydrop
NODE_ENV=development
NEXT_PUBLIC_API_URL=https://app.local.skydrop.zone

# Production (1Password secrets)
DATABASE_URL=postgresql://user:pass@postgres:5432/skydrop
NODE_ENV=production
NEXT_PUBLIC_API_URL=https://app.yourdomain.com
```

### Resource Configuration

```yaml
# Adjust resources in manifests
resources:
  requests:
    memory: '256Mi'
    cpu: '250m'
  limits:
    memory: '512Mi'
    cpu: '500m'
```

### Storage Configuration

```yaml
# Adjust storage size
spec:
  resources:
    requests:
      storage: 10Gi # Change as needed
```

## Monitoring Setup (Optional)

### Enable Monitoring Stack

```bash
# Deploy Prometheus and Grafana
kubectl apply -f local/monitoring/

# Access Grafana
open https://grafana.local.skydrop.zone:47281
# Default credentials: admin/admin
```

### Custom Dashboards

Import the included dashboards:

- **Application Metrics**: App performance, requests, errors
- **Infrastructure Metrics**: CPU, memory, disk usage
- **Database Metrics**: PostgreSQL performance

## Troubleshooting

### Common Issues

#### 1. Cluster Won't Start

```bash
# Check Docker
docker ps

# Reset cluster
pnpm run cluster:reset

# Check k3d logs
k3d cluster list
```

#### 2. SSL Certificate Issues

```bash
# Regenerate certificates
pnpm run certs:clean
pnpm run certs:generate

# Check certificate in browser
openssl s_client -connect app.local.skydrop.zone:443
```

#### 3. Application Won't Deploy

```bash
# Check pod status
kubectl get pods -n skydrop

# Check logs
kubectl logs -f deployment/skydrop-app -n skydrop

# Check events
kubectl get events -n skydrop
```

#### 4. Database Connection Issues

```bash
# Check PostgreSQL pod
kubectl get pods -l app.kubernetes.io/name=postgresql -n skydrop

# Check database logs
kubectl logs -f statefulset/postgres -n skydrop

# Test connection from app pod
kubectl exec -it deployment/skydrop-app -n skydrop -- psql $DATABASE_URL
```

#### 5. Ingress/Domain Issues

```bash
# Check ingress status
kubectl get ingress -n skydrop

# Check Traefik dashboard
open https://traefik.local.skydrop.zone:47281

# Check hosts file
cat /etc/hosts | grep skydrop
```

### Debug Commands

```bash
# Comprehensive status check
pnpm run status

# View all logs
pnpm run logs

# Interactive pod access
kubectl exec -it deployment/skydrop-app -n skydrop -- /bin/sh

# Port forward for debugging
kubectl port-forward svc/postgres 5432:5432 -n skydrop
```

### Clean Up

```bash
# Remove everything and start fresh
pnpm run cleanup

# Or manually
pnpm run cluster:reset
pnpm run hosts:clean
pnpm run certs:clean
```

## CI/CD Integration

### GitHub Actions

See `.github/workflows/deploy.yml` for automated deployment pipeline.

### Manual Deployment

```bash
# Build and push image
docker build -t ghcr.io/yourusername/skydrop:latest .
docker push ghcr.io/yourusername/skydrop:latest

# Update deployment
kubectl set image deployment/skydrop-app app=ghcr.io/yourusername/skydrop:latest -n skydrop
```

## Best Practices

### Security

- ✅ Always use HTTPS in production
- ✅ Keep secrets in 1Password, not in code
- ✅ Regularly update base images
- ✅ Use network policies for isolation
- ✅ Monitor for security updates

### Performance

- ✅ Set appropriate resource limits
- ✅ Use readiness/liveness probes
- ✅ Enable horizontal pod autoscaling in production
- ✅ Monitor application metrics

### Cost Optimization

- ✅ Use spot instances where appropriate
- ✅ Set resource requests accurately
- ✅ Monitor resource usage
- ✅ Clean up unused resources

### Maintenance

- ✅ Regular backups
- ✅ Keep dependencies updated
- ✅ Monitor cluster health
- ✅ Test disaster recovery procedures

This deployment guide provides everything needed to run SkyDrop in both development and production
environments with confidence and security.
