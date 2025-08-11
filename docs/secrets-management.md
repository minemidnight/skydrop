# Secret Management with 1Password

SkyDrop uses 1Password for centralized secret management, eliminating the need for `.env` files and hardcoded credentials.

## Overview

- **Centralized**: All secrets stored in 1Password vault named "skydrop"
- **Tagged**: Secrets are organized using tags for easy filtering
- **Automated**: Environment files can be auto-generated from secrets
- **Secure**: No secrets in code or configuration files

## Setup

### 1. Install 1Password CLI

```bash
# macOS
brew install 1password-cli

# Linux
curl -sS https://downloads.1password.com/linux/keys/1password.asc | sudo gpg --dearmor --output /usr/share/keyrings/1password-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/1password-archive-keyring.gpg] https://downloads.1password.com/linux/debian/$(dpkg --print-architecture) stable main" | sudo tee /etc/apt/sources.list.d/1password.list
sudo apt update && sudo apt install 1password-cli
```

### 2. Authenticate

```bash
# Sign in to your 1Password account
op signin

# Verify authentication
skydrop secrets validate
```

### 3. Create Vault

```bash
# Create the skydrop vault (if it doesn't exist)
op vault create skydrop
```

## Secret Organization

### Tagging Strategy

Secrets are organized using tags:

- `environment`: development, staging, production
- `type`: database, api-key, auth, encryption
- `component`: web, cli, infrastructure

### Example Secrets

```bash
# Database URL for development
op item create --vault=skydrop --title="database-url-dev" \
  --category=password \
  --tags="environment=development,type=database" \
  password="postgresql://postgres:postgres@localhost:5432/skydrop"

# Admin password for production
op item create --vault=skydrop --title="admin-password-prod" \
  --category=password \
  --tags="environment=production,type=auth" \
  password="secure-admin-password"
```

## CLI Usage

### Generate Environment File

```bash
# Generate .env for development
skydrop secrets env --environment development --output .env

# Generate for production
skydrop secrets env --environment production --output .env.production --force
```

### Get Individual Secrets

```bash
# Get a secret by name
skydrop secrets get database-url-dev

# Show the actual value (use with caution)
skydrop secrets get database-url-dev --show
```

### List Secrets

```bash
# List all development secrets
skydrop secrets list --tags environment=development

# List database secrets
skydrop secrets list --tags type=database
```

### Validate Setup

```bash
# Check 1Password CLI setup
skydrop secrets validate
```

## Kubernetes Integration

### 1Password Operator

The 1Password Kubernetes Operator automatically syncs secrets from 1Password to Kubernetes secrets.

```bash
# Deploy the operator
kubectl apply -f infrastructure/local/secrets/onepassword-operator.yaml

# Create secret references
kubectl apply -f infrastructure/local/secrets/app-secrets.yaml
```

### Secret References

Secrets are referenced in Kubernetes manifests:

```yaml
apiVersion: onepassword.com/v1
kind: OnePasswordItem
metadata:
  name: database-url
  namespace: skydrop
spec:
  itemPath: "vaults/skydrop/items/database-url-dev"
```

## Development Workflow

### 1. Local Development

```bash
# Generate local environment file
skydrop secrets env --environment development

# Start development
pnpm dev
```

### 2. Adding New Secrets

```bash
# Add secret to 1Password
op item create --vault=skydrop --title="new-api-key" \
  --category=password \
  --tags="environment=development,type=api-key" \
  password="your-api-key"

# Regenerate environment file
skydrop secrets env --environment development --force
```

### 3. Production Deployment

```bash
# Secrets are automatically synced via 1Password Operator
# No manual environment file generation needed
```

## Security Best Practices

### Do's

- ✅ Store all secrets in 1Password vault
- ✅ Use descriptive titles and tags
- ✅ Generate environment files locally only
- ✅ Use the 1Password Operator for Kubernetes
- ✅ Regularly rotate secrets

### Don'ts

- ❌ Commit `.env` files to version control
- ❌ Hardcode secrets in source code
- ❌ Share secrets via chat or email
- ❌ Use weak or default passwords
- ❌ Store secrets in CI/CD variables

## Troubleshooting

### Authentication Issues

```bash
# Re-authenticate
op signin --force

# Check account status
op account list
```

### Missing Secrets

```bash
# List all items in vault
op item list --vault=skydrop

# Check secret exists
op item get "secret-name" --vault=skydrop
```

### Kubernetes Operator Issues

```bash
# Check operator status
kubectl get pods -n onepassword-operator-system

# Check secret sync status
kubectl get onepassworditems -n skydrop

# View operator logs
kubectl logs -n onepassword-operator-system deployment/onepassword-operator
```

## Migration from .env Files

### 1. Audit Current Secrets

```bash
# Scan for hardcoded secrets
pnpm run audit:secrets
```

### 2. Move Secrets to 1Password

For each secret found:

```bash
# Create in 1Password
op item create --vault=skydrop --title="SECRET_NAME" \
  --category=password \
  --tags="environment=development,type=appropriate-type" \
  password="secret-value"
```

### 3. Update Code

Replace direct environment variable access with the secrets package:

```typescript
// Before
const dbUrl = process.env.DATABASE_URL;

// After
import { createSecretManager } from '@skydrop/secrets';

const secretManager = createSecretManager();
const dbUrl = await secretManager.getSecret('database-url');
```

### 4. Generate New Environment Files

```bash
# Generate from 1Password
skydrop secrets env --environment development

# Remove old .env files
rm .env.old
```

## API Reference

### SecretManager

```typescript
import { createSecretManager } from '@skydrop/secrets';

const secretManager = createSecretManager({
  config: {
    vault: 'skydrop',
    environment: 'development',
    cache: { enabled: true, ttl: 300 }
  }
});

// Get secret by name
const secret = await secretManager.getSecret('database-url');

// Get secrets by tags
const secrets = await secretManager.getSecretsByTags({
  environment: 'development',
  type: 'database'
});

// Generate environment file
const envContent = await secretManager.generateEnvFile({
  environment: 'development'
});
```