# Task Completion Checklist

When completing any development task, run these commands to ensure code quality:

## Required Validation Commands
```bash
# 1. Type checking (must pass)
pnpm typecheck

# 2. Linting (must pass)
pnpm lint

# 3. Unit tests (must pass)  
pnpm test

# 4. Build verification (must pass)
pnpm build
```

## Additional Quality Checks
```bash
# E2E tests (if UI changes)
pnpm test:e2e

# Test coverage (if significant logic changes)
pnpm test:coverage
```

## Database Changes
If modifying Prisma schema:
```bash
# Generate new migration
pnpm prisma migrate dev --name <descriptive_name>

# Verify seed still works
pnpm prisma db seed
```

## Git Workflow
- Husky hooks will automatically run linting on staged files
- All commits should pass the validation commands above
- Follow conventional commit messages where possible

## Deployment Verification
Before deploying:
```bash
# Verify Kubernetes deployment
pnpm run deploy

# Test full stack locally
pnpm run status
```

The validation pattern referenced in .cursor/tasks is: `pnpm typecheck && pnpm test && pnpm build`