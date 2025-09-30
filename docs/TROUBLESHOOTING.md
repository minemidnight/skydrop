# 🔧 SkyDrop Infrastructure Troubleshooting

## Quick Diagnosis

### Health Check Commands

```bash
# Overall system status
pnpm run status

# Cluster health
kubectl get nodes
kubectl get pods --all-namespaces

# Application status
kubectl get all -n skydrop

# Recent events
kubectl get events -n skydrop --sort-by='.lastTimestamp'
```

## Common Issues & Solutions

### 1. Setup Script Fails

#### Prerequisites Missing

**Problem**: `setup:local` fails with "Missing required tools"

```bash
Missing required tools: k3d, mkcert
```

**Solution**:

```bash
# macOS
brew install k3d mkcert

# Linux
curl -s https://raw.githubusercontent.com/k3d-io/k3d/main/install.sh | bash
wget -O mkcert https://github.com/FiloSottile/mkcert/releases/latest/download/mkcert-v1.4.4-linux-amd64
chmod +x mkcert && sudo mv mkcert /usr/local/bin/

# Windows
choco install k3d mkcert
```

#### Docker Not Running

**Problem**:

```bash
Cannot connect to the Docker daemon at unix:///var/run/docker.sock
```

**Solution**:

```bash
# Start Docker Desktop (macOS/Windows)
open -a Docker

# Linux - start Docker service
sudo systemctl start docker
sudo systemctl enable docker
```

### 2. Cluster Issues

#### k3d Cluster Won't Start

**Problem**: Cluster creation hangs or fails

```bash
ERRO[0060] Failed Cluster Start: context deadline exceeded
```

**Solution**:

```bash
# Clean up any existing cluster
k3d cluster delete skydrop

# Reset Docker if needed
docker system prune -af

# Try creating cluster manually
k3d cluster create skydrop --config local/k3d-config.yaml --wait --timeout 120s
```

#### Nodes Not Ready

**Problem**:

```bash
NAME                     STATUS     ROLES                  AGE
k3d-skydrop-server-0     NotReady   control-plane,master   5m
```

**Solution**:

```bash
# Check node conditions
kubectl describe node k3d-skydrop-server-0

# Common fixes
kubectl get events --all-namespaces | grep -i error

# If disk pressure
docker system prune -af

# Restart cluster
k3d cluster stop skydrop
k3d cluster start skydrop
```

### 3. SSL Certificate Issues

#### Certificate Generation Fails

**Problem**:

```bash
Error: failed to generate certificate: mkcert is not installed
```

**Solution**:

```bash
# Install mkcert
brew install mkcert  # macOS
# or follow platform-specific instructions

# Initialize mkcert
mkcert -install

# Generate certificates
pnpm run certs:generate
```

#### Browser Shows "Not Secure"

**Problem**: HTTPS warnings in browser despite local certificates

**Solution**:

```bash
# Reinstall root CA
mkcert -uninstall
mkcert -install

# Regenerate certificates
pnpm run certs:clean
pnpm run certs:generate

# Restart browser completely
# Chrome: Close all windows and reopen
# Firefox: Clear security certificates in settings
```

#### Certificate Not Found in Kubernetes

**Problem**:

```bash
Error: secret "skydrop-tls" not found
```

**Solution**:

```bash
# Check if secret exists
kubectl get secrets -n skydrop

# Recreate secret
pnpm run certs:generate

# Or manually create
kubectl create secret tls skydrop-tls \
  --cert=local/certs/tls.crt \
  --key=local/certs/tls.key \
  -n skydrop
```

### 4. DNS/Hosts File Issues

#### Domain Not Resolving

**Problem**: `app.local.skydrop.zone:47281` doesn't resolve

**Solution**:

```bash
# Check hosts file
cat /etc/hosts | grep skydrop
# Windows (PowerShell)
Get-Content C:\\Windows\\System32\\drivers\\etc\\hosts | Select-String skydrop

# Update hosts file
pnpm run hosts:update

# Manual entry (if script fails)
echo "127.0.0.1 app.local.skydrop.zone" | sudo tee -a /etc/hosts
echo "127.0.0.1 admin.local.skydrop.zone" | sudo tee -a /etc/hosts
echo "127.0.0.1 traefik.local.skydrop.zone" | sudo tee -a /etc/hosts
# Windows (PowerShell)
Add-Content C:\\Windows\\System32\\drivers\\etc\\hosts "127.0.0.1 app.local.skydrop.zone"
Add-Content C:\\Windows\\System32\\drivers\\etc\\hosts "127.0.0.1 admin.local.skydrop.zone"
Add-Content C:\\Windows\\System32\\drivers\\etc\\hosts "127.0.0.1 traefik.local.skydrop.zone"

# Test resolution
nslookup app.local.skydrop.zone
ping app.local.skydrop.zone
```

#### Permission Denied on Hosts Update

**Problem**:

```bash
Error: EACCES: permission denied, open '/etc/hosts'
```

**Solution**:

```bash
# Run with sudo
sudo pnpm run hosts:update

# Or add entries manually
sudo vi /etc/hosts
# Add these lines:
127.0.0.1 app.local.skydrop.zone
127.0.0.1 admin.local.skydrop.zone
127.0.0.1 traefik.local.skydrop.zone
127.0.0.1 grafana.local.skydrop.zone
```

### 5. Application Deployment Issues

#### Pods Stuck in Pending

**Problem**: Pods won't start

```bash
NAME                          READY   STATUS    RESTARTS   AGE
skydrop-app-xxx-xxx           0/1     Pending   0          5m
```

**Solution**:

```bash
# Check pod events
kubectl describe pod skydrop-app-xxx-xxx -n skydrop

# Common causes:
# 1. Resource constraints
kubectl describe nodes

# 2. Image pull issues
kubectl get events -n skydrop | grep -i "failed to pull"

# 3. Volume mounting issues
kubectl get pvc -n skydrop
```

#### Image Pull Errors

**Problem**:

```bash
Failed to pull image "ghcr.io/minemidnight/skydrop:latest": rpc error
```

**Solution**:

```bash
# Check if image exists
docker pull ghcr.io/minemidnight/skydrop:latest

# Build image locally if needed
cd .. # Back to main project
docker build -t ghcr.io/minemidnight/skydrop:latest .

# Import to k3d
k3d image import ghcr.io/minemidnight/skydrop:latest -c skydrop

# Or use local registry
docker tag ghcr.io/minemidnight/skydrop:latest localhost:5000/skydrop:latest
docker push localhost:5000/skydrop:latest
# Update deployment to use localhost:5000/skydrop:latest
```

#### Database Connection Errors

**Problem**: App can't connect to PostgreSQL

```bash
Error: connect ECONNREFUSED postgres:5432
```

**Solution**:

```bash
# Check PostgreSQL pod
kubectl get pods -l app.kubernetes.io/name=postgresql -n skydrop

# Check PostgreSQL logs
kubectl logs statefulset/postgres -n skydrop

# Test connection from app pod
kubectl exec -it deployment/skydrop-app -n skydrop -- \
  psql postgresql://postgres:postgres@postgres:5432/skydrop

# Check service
kubectl get svc postgres -n skydrop

# Check endpoints
kubectl get endpoints postgres -n skydrop
```

### 6. Traefik/Ingress Issues

#### Traefik Dashboard Not Accessible

**Problem**: `https://traefik.local.skydrop.zone:47281` returns error

**Solution**:

```bash
# Check Traefik pod
kubectl get pods -l app.kubernetes.io/name=traefik -n skydrop

# Check Traefik logs
kubectl logs deployment/traefik -n skydrop

# Check service
kubectl get svc traefik -n skydrop

# Port forward for debugging
kubectl port-forward svc/traefik 8080:8080 -n skydrop
# Then access http://localhost:8080
```

#### Ingress Not Working

**Problem**: Routes not reaching application

**Solution**:

```bash
# Check ingress resource
kubectl get ingress -n skydrop
kubectl describe ingress skydrop-ingress -n skydrop

# Check if Traefik sees the ingress
kubectl logs deployment/traefik -n skydrop | grep -i ingress

# Test service directly
kubectl port-forward svc/skydrop-app 3000:80 -n skydrop
# Access http://localhost:47200
```

#### SSL/TLS Issues with Traefik

**Problem**: SSL termination not working

**Solution**:

```bash
# Check TLS secret
kubectl get secret skydrop-tls -n skydrop -o yaml

# Check Traefik configuration
kubectl get configmap traefik-config -n skydrop -o yaml

# Check middleware
kubectl get middleware -n skydrop
```

### 7. Storage Issues

#### Persistent Volume Claims Stuck

**Problem**: PVC remains in Pending state

**Solution**:

```bash
# Check PVC status
kubectl get pvc -n skydrop
kubectl describe pvc postgres-pvc -n skydrop

# Check storage class
kubectl get storageclass

# Check available storage
kubectl get pv

# For k3d, ensure local-path storage is available
kubectl get pods -n kube-system | grep local-path
```

#### Database Data Lost

**Problem**: Data disappears after pod restart

**Solution**:

```bash
# Check if PVC is bound
kubectl get pvc postgres-pvc -n skydrop

# Check volume mount in pod
kubectl describe pod postgres-0 -n skydrop

# Check StatefulSet vs Deployment (should be StatefulSet)
kubectl get statefulset postgres -n skydrop

# Backup data before troubleshooting
kubectl exec postgres-0 -n skydrop -- pg_dump -U postgres skydrop > backup.sql
```

### 8. Performance Issues

#### High Memory Usage

**Problem**: Pods using too much memory

**Solution**:

```bash
# Check resource usage
kubectl top pods -n skydrop
kubectl top nodes

# Adjust resource limits
kubectl edit deployment skydrop-app -n skydrop

# Check for memory leaks in logs
kubectl logs deployment/skydrop-app -n skydrop | grep -i memory
```

#### Slow Response Times

**Problem**: Application responding slowly

**Solution**:

```bash
# Check resource constraints
kubectl describe pod skydrop-app-xxx -n skydrop

# Check database performance
kubectl exec postgres-0 -n skydrop -- psql -U postgres -c "
  SELECT query, calls, mean_exec_time
  FROM pg_stat_statements
  ORDER BY mean_exec_time DESC
  LIMIT 10;"

# Check network latency
kubectl exec deployment/skydrop-app -n skydrop -- ping postgres
```

## Debug Tools & Commands

### Essential Debug Commands

```bash
# Comprehensive cluster overview
kubectl get all --all-namespaces

# Resource usage
kubectl top nodes
kubectl top pods -A

# Events across cluster
kubectl get events --all-namespaces --sort-by='.lastTimestamp'

# Pod logs with follow
kubectl logs -f deployment/skydrop-app -n skydrop

# Execute commands in pod
kubectl exec -it deployment/skydrop-app -n skydrop -- /bin/sh

# Port forwarding for debugging
kubectl port-forward svc/postgres 5432:5432 -n skydrop
kubectl port-forward svc/skydrop-app 3000:80 -n skydrop
kubectl port-forward svc/traefik 8080:8080 -n skydrop
```

### Using k9s (Recommended)

```bash
# Install k9s
brew install k9s  # macOS
# or download from https://k9scli.io/

# Launch k9s
k9s

# Useful k9s shortcuts:
# :pods - view pods
# :svc - view services
# :ing - view ingress
# :ns skydrop - switch to skydrop namespace
# l - view logs
# d - describe resource
# e - edit resource
```

### Using Headlamp

```bash
# Install Headlamp
brew install --cask headlamp  # macOS
# or download from https://headlamp.dev/

# Connect to cluster (auto-detects kubeconfig)
headlamp
```

## Emergency Procedures

### Complete Reset

```bash
# Nuclear option - destroys everything
pnpm run cleanup

# Step by step:
k3d cluster delete skydrop
pnpm run hosts:clean
pnpm run certs:clean
docker system prune -af

# Start fresh
pnpm run setup:local
```

### Backup Critical Data

```bash
# Backup database
kubectl exec postgres-0 -n skydrop -- pg_dump -U postgres skydrop > backup-$(date +%Y%m%d).sql

# Backup persistent volume
kubectl get pvc postgres-pvc -n skydrop -o yaml > pvc-backup.yaml
```

### Recovery from Backup

```bash
# Restore database
kubectl cp backup-20240809.sql postgres-0:/tmp/restore.sql -n skydrop
kubectl exec postgres-0 -n skydrop -- psql -U postgres skydrop < /tmp/restore.sql
```

## Getting Help

### Log Collection

```bash
# Collect all logs
mkdir debug-logs
kubectl logs deployment/skydrop-app -n skydrop > debug-logs/app.log
kubectl logs statefulset/postgres -n skydrop > debug-logs/postgres.log
kubectl logs deployment/traefik -n skydrop > debug-logs/traefik.log
kubectl get events -n skydrop > debug-logs/events.log
kubectl describe all -n skydrop > debug-logs/resources.log

# Compress and share
tar -czf debug-logs.tar.gz debug-logs/
```

### Support Information

When asking for help, include:

1. Operating system and version
2. Docker, k3d, kubectl versions
3. Error messages (full text)
4. Output of `pnpm run status`
5. Recent changes made
6. Steps to reproduce

Remember: Most issues are resolved by checking logs and ensuring all prerequisites are properly
installed. When in doubt, try a clean restart of the problematic component first.
