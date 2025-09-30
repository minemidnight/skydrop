import { existsSync, readFileSync, readdirSync } from 'fs';
import { join, parse as parsePath, resolve } from 'path';

import { parseAllDocuments } from 'yaml';

interface ManifestMetadata {
  name?: string;
  namespace?: string;
}

interface OnePasswordSpec {
  itemPath?: string;
}

interface KubernetesManifest {
  apiVersion?: string;
  kind?: string;
  metadata?: ManifestMetadata;
  spec?: OnePasswordSpec;
  stringData?: Record<string, unknown>;
}

interface ValidationOptions {
  repoRoot?: string;
}

export class SecretsValidationError extends Error {
  public readonly issues: string[];

  constructor(message: string, issues: string[]) {
    super(message);
    this.name = 'SecretsValidationError';
    this.issues = issues;
  }
}

function resolveRepoRoot(startDir: string): string {
  let currentDir = resolve(startDir);

  while (true) {
    const workspaceFile = join(currentDir, 'pnpm-workspace.yaml');
    if (existsSync(workspaceFile)) {
      return currentDir;
    }

    const { root, dir } = parsePath(currentDir);
    if (currentDir === root) {
      break;
    }
    currentDir = dir;
  }

  throw new SecretsValidationError('Unable to locate repository root.', [
    'Run commands from within the SkyDrop monorepo or pass repoRoot explicitly.',
  ]);
}

function parseManifests(filePath: string): KubernetesManifest[] {
  const raw = readFileSync(filePath, 'utf8');
  const documents = parseAllDocuments(raw);

  return documents
    .map(document => {
      const value = document.toJS();
      if (!value || typeof value !== 'object') {
        return null;
      }
      return value as KubernetesManifest;
    })
    .filter((manifest): manifest is KubernetesManifest => Boolean(manifest));
}

function createIssuesError(filePath: string, issues: string[]): SecretsValidationError {
  return new SecretsValidationError(
    `Secret manifest validation failed for ${filePath}`,
    issues
  );
}

export function validateLocalSecretsManifest(options: ValidationOptions = {}): void {
  const repoRoot = options.repoRoot ? resolve(options.repoRoot) : resolveRepoRoot(process.cwd());
  const manifestPath = join(repoRoot, 'infrastructure/local/secrets/local-secrets.yaml');

  if (!existsSync(manifestPath)) {
    throw createIssuesError(manifestPath, [
      'Local secret manifest is missing. Generate it via the 1Password instructions in docs/development/setup.md.',
    ]);
  }

  const manifests = parseManifests(manifestPath);
  const issues: string[] = [];

  if (manifests.length === 0) {
    issues.push('Manifest file does not contain a valid Kubernetes document.');
  }

  manifests.forEach(manifest => {
    if (manifest.kind !== 'OnePasswordItem') {
      issues.push('Manifest must define a OnePasswordItem custom resource.');
    }

    if (manifest.stringData && Object.keys(manifest.stringData).length > 0) {
      issues.push('Local manifest must not embed plaintext values via stringData.');
    }

    const itemPath = manifest.spec?.itemPath;
    if (typeof itemPath !== 'string' || itemPath.trim().length === 0) {
      issues.push('spec.itemPath is required for OnePassword-backed secrets.');
    } else if (!itemPath.includes('SkyDrop-Development')) {
      issues.push(
        `spec.itemPath must reference the SkyDrop-Development vault (received: ${itemPath}).`
      );
    }

    const name = manifest.metadata?.name;
    if (name !== 'skydrop-secrets') {
      issues.push(`Manifest metadata.name must be "skydrop-secrets" (received: ${name ?? 'unknown'}).`);
    }
  });

  if (issues.length > 0) {
    throw createIssuesError(manifestPath, issues);
  }
}

export function validateProductionSecretsManifests(
  options: ValidationOptions = {}
): void {
  const repoRoot = options.repoRoot ? resolve(options.repoRoot) : resolveRepoRoot(process.cwd());
  const secretsDir = join(repoRoot, 'infrastructure/production/secrets');

  if (!existsSync(secretsDir)) {
    throw new SecretsValidationError(
      'Production secrets directory is missing.',
      ['Expected to find infrastructure/production/secrets.']
    );
  }

  const files = readdirSync(secretsDir).filter(file => file.endsWith('.yaml') || file.endsWith('.yml'));

  const issues: string[] = [];

  files.forEach(file => {
    const filePath = join(secretsDir, file);
    const manifests = parseManifests(filePath);

    if (manifests.length === 0) {
      issues.push(`${file}: no Kubernetes documents detected.`);
      return;
    }

    manifests.forEach(manifest => {
      if (manifest.kind !== 'OnePasswordItem') {
        issues.push(`${file}: secrets must be sourced from 1Password (expected OnePasswordItem).`);
      }

      if (manifest.stringData && Object.keys(manifest.stringData).length > 0) {
        issues.push(`${file}: plaintext stringData entries are not permitted in production.`);
      }

      const itemPath = manifest.spec?.itemPath;
      if (typeof itemPath !== 'string' || itemPath.trim().length === 0) {
        issues.push(`${file}: spec.itemPath is required.`);
      } else if (!itemPath.includes('SkyDrop-Production')) {
        issues.push(
          `${file}: spec.itemPath must reference the SkyDrop-Production vault (received: ${itemPath}).`
        );
      }
    });
  });

  if (issues.length > 0) {
    throw new SecretsValidationError('Production secret manifest validation failed.', issues);
  }
}

export function validateSecretsManifests(options: ValidationOptions = {}): void {
  const repoRoot = options.repoRoot ? resolve(options.repoRoot) : resolveRepoRoot(process.cwd());

  validateLocalSecretsManifest({ repoRoot });
  validateProductionSecretsManifests({ repoRoot });
}
