# Design Document

## Overview

This design outlines the comprehensive cleanup and modernization of the SkyDrop codebase. The approach focuses on systematic cleanup while maintaining functionality, establishing modern development practices, and creating a maintainable foundation for future development.

## Architecture

### Current State Analysis

The codebase currently has several architectural issues:
- Mixed infrastructure approaches (Docker Compose + Kubernetes)
- Scattered configuration files (.env, .env.example, env.example)
- Inconsistent file extensions (.js mixed with .ts)
- Poor directory organization (test-results in root, scattered data)
- Legacy tooling and incomplete migrations

### Target Architecture

```
skydivingapp/
├── .kiro/                          # Kiro configuration
├── src/                            # Application source code
├── infrastructure/                 # All infrastructure code
│   ├── packages/cli/              # Unified CLI tool
│   └── local/                     # Local K8s manifests
├── packages/                       # Shared packages
├── tests/                         # All test files
├── docs/                          # Documentation
├── scripts/                       # Build and utility scripts
└── [config files]                # Root-level configs only
```

## Components and Interfaces

### 1. Configuration Management System

**Purpose:** Consolidate and organize all configuration files

**Components:**
- Single `.env.example` with comprehensive documentation
- Consolidated `.gitignore` with proper exclusions
- Unified `package.json` scripts using the CLI
- TypeScript configuration inheritance

**Interface:**
```typescript
interface ProjectConfig {
  environment: EnvironmentConfig;
  build: BuildConfig;
  infrastructure: InfraConfig;
  testing: TestConfig;
}
```

### 2. Unified CLI System

**Purpose:** Replace scattered pnpm scripts with a single CLI tool

**Components:**
- `@skydrop/cli` package with TypeScript
- Command structure: `sd <command> <subcommand> [options]`
- Safety guards for destructive operations
- Comprehensive help and documentation

**Interface:**
```typescript
interface CLICommand {
  name: string;
  description: string;
  options: CLIOption[];
  action: (args: any, options: any) => Promise<void>;
  safeguards?: SafeguardConfig;
}

interface SafeguardConfig {
  requireConfirmation: boolean;
  confirmationMessage: string;
  destructive: boolean;
}
```

**Command Structure:**
```
sd setup [--force] [--skip-deps]     # Full environment setup
sd cluster start|stop|reset          # Cluster management
sd deploy [--watch] [--force]        # Application deployment
sd status [--detailed]               # System health check
sd logs [--follow] [--component]     # Log management
sd token [--copy] [--ttl]           # Authentication tokens
sd reset [--confirm] [--data]        # Safe reset operations
```

### 3. Build System Modernization

**Purpose:** Implement consistent, fast builds with modern tooling

**Components:**
- Turbopack for all development builds
- Unified package.json scripts
- Proper workspace configuration
- TypeScript-first approach

**Configuration:**
```typescript
// turbo.json
{
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "outputs": []
    },
    "test": {
      "dependsOn": ["build"],
      "outputs": ["coverage/**"]
    }
  }
}
```

### 4. File System Organization

**Purpose:** Create a clean, logical directory structure

**Migration Strategy:**
1. **Root Cleanup:** Remove unnecessary files and consolidate configs
2. **Test Organization:** Move all test files to `tests/` directory
3. **Data Consolidation:** Organize data files with clear purposes
4. **Generated File Management:** Proper gitignore for build artifacts

**Directory Mapping:**
```
Current → Target
test-results/ → tests/results/
data/ → tests/fixtures/ (if test data) or src/data/ (if app data)
.cursor/tasks/ → docs/tasks/ or .kiro/specs/
scripts/ → infrastructure/scripts/ (if infra) or src/scripts/ (if app)
```

### 5. Infrastructure Cleanup

**Purpose:** Complete migration to Kubernetes-only infrastructure

**Components:**
- Remove all Docker Compose files
- Consolidate K8s manifests
- Unified CLI for all operations
- Proper environment separation

**Cleanup Actions:**
- Delete `docker-compose.yml`
- Delete `Dockerfile` (move to infrastructure if needed)
- Remove Docker-related scripts
- Update documentation

### 6. TypeScript Migration

**Purpose:** Ensure all JavaScript files use TypeScript

**Migration Strategy:**
1. **Identify JS Files:** Scan for .js files that should be .ts
2. **Add Type Annotations:** Add proper TypeScript types
3. **Update Imports:** Fix import statements
4. **Configuration Updates:** Update tsconfig.json for strict mode

**Type Safety Configuration:**
```typescript
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "noImplicitReturns": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  }
}
```

## Data Models

### Configuration Models

```typescript
interface EnvironmentConfig {
  database: DatabaseConfig;
  auth: AuthConfig;
  external: ExternalServiceConfig;
  features: FeatureFlags;
}

interface BuildConfig {
  target: 'development' | 'production';
  optimization: boolean;
  sourceMaps: boolean;
  turbopack: boolean;
}
```

### CLI Models

```typescript
interface CommandResult {
  success: boolean;
  message: string;
  data?: any;
  warnings?: string[];
  errors?: string[];
}

interface SystemStatus {
  cluster: ComponentStatus;
  database: ComponentStatus;
  application: ComponentStatus;
  ingress: ComponentStatus;
}
```

## Error Handling

### CLI Error Handling

1. **Graceful Failures:** All commands should fail gracefully with helpful messages
2. **Rollback Capability:** Destructive operations should support rollback
3. **Validation:** Pre-flight checks before executing operations
4. **Logging:** Comprehensive logging for debugging

### Migration Error Handling

1. **Backup Strategy:** Create backups before major changes
2. **Incremental Migration:** Break changes into small, reversible steps
3. **Validation Checks:** Verify each step before proceeding
4. **Recovery Procedures:** Clear recovery steps for each operation

## Testing Strategy

### Test Organization

```
tests/
├── unit/                   # Unit tests
├── integration/           # Integration tests
├── e2e/                   # End-to-end tests
├── fixtures/              # Test data
├── results/               # Test results (gitignored)
└── utils/                 # Test utilities
```

### CLI Testing

1. **Command Testing:** Test each CLI command in isolation
2. **Integration Testing:** Test command combinations
3. **Safety Testing:** Verify safeguards work correctly
4. **Error Testing:** Test error handling and recovery

### Migration Testing

1. **Before/After Validation:** Verify functionality after each migration step
2. **Rollback Testing:** Test rollback procedures
3. **Performance Testing:** Ensure no performance regressions
4. **Security Testing:** Verify security improvements

## Implementation Phases

### Phase 1: Foundation Cleanup
- Remove unnecessary files
- Consolidate configurations
- Update .gitignore
- Basic directory reorganization

### Phase 2: CLI Development
- Build unified CLI tool
- Implement core commands
- Add safety guards
- Create comprehensive help

### Phase 3: Infrastructure Migration
- Remove Docker Compose
- Consolidate K8s manifests
- Update deployment processes
- Test infrastructure operations

### Phase 4: TypeScript Migration
- Convert remaining JS files
- Add proper type annotations
- Update build configuration
- Fix type errors

### Phase 5: Testing & Documentation
- Reorganize test files
- Update documentation
- Add comprehensive testing
- Final validation

## Security Considerations

### Environment Security
- Proper secret management
- No hardcoded credentials
- Secure defaults
- Environment isolation

### CLI Security
- Input validation
- Safe defaults
- Confirmation for destructive operations
- Audit logging

### Infrastructure Security
- Secure K8s configurations
- Network policies
- Resource limits
- Security scanning

## Performance Considerations

### Build Performance
- Turbopack for fast development builds
- Proper caching strategies
- Incremental builds
- Parallel processing

### CLI Performance
- Fast command execution
- Efficient status checks
- Minimal dependencies
- Caching where appropriate

## Monitoring and Observability

### CLI Monitoring
- Command execution tracking
- Error rate monitoring
- Performance metrics
- Usage analytics

### System Health
- Comprehensive status checks
- Health endpoints
- Alerting for failures
- Performance monitoring