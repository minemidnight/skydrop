import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  SecretsValidationError,
  validateLocalSecretsManifest,
  validateProductionSecretsManifests,
} from './secret-validation.js';

const tempRepos: string[] = [];

function createTempRepo(): string {
  const repoRoot = mkdtempSync(join(tmpdir(), 'skydrop-secrets-'));
  tempRepos.push(repoRoot);
  writeFileSync(join(repoRoot, 'pnpm-workspace.yaml'), 'packages:\n  - apps/*\n');
  return repoRoot;
}

afterEach(() => {
  while (tempRepos.length > 0) {
    const dir = tempRepos.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('secret manifest validation', () => {
  it('accepts OnePassword-backed local manifests', () => {
    const repoRoot = createTempRepo();
    const manifestDir = join(repoRoot, 'infrastructure/local/secrets');
    mkdirSync(manifestDir, { recursive: true });
    writeFileSync(
      join(manifestDir, 'local-secrets.yaml'),
      `apiVersion: onepassword.com/v1\n` +
        `kind: OnePasswordItem\n` +
        `metadata:\n  name: skydrop-secrets\n` +
        `spec:\n  itemPath: "vaults/SkyDrop-Development/items/skydrop-local-application-secrets"\n`
    );

    expect(() => validateLocalSecretsManifest({ repoRoot })).not.toThrow();
  });

  it('rejects local manifests with plaintext stringData', () => {
    const repoRoot = createTempRepo();
    const manifestDir = join(repoRoot, 'infrastructure/local/secrets');
    mkdirSync(manifestDir, { recursive: true });
    writeFileSync(
      join(manifestDir, 'local-secrets.yaml'),
      `apiVersion: v1\n` +
        `kind: Secret\n` +
        `metadata:\n  name: skydrop-secrets\n` +
        `stringData:\n  DATABASE_URL: postgres://example`
    );

    expect(() => validateLocalSecretsManifest({ repoRoot })).toThrowError(
      SecretsValidationError
    );
  });

  it('accepts production OnePassword manifests pointing at the production vault', () => {
    const repoRoot = createTempRepo();
    const manifestDir = join(repoRoot, 'infrastructure/production/secrets');
    mkdirSync(manifestDir, { recursive: true });
    writeFileSync(
      join(manifestDir, 'app-secrets.yaml'),
      `apiVersion: onepassword.com/v1\n` +
        `kind: OnePasswordItem\n` +
        `metadata:\n  name: prod-secret\n` +
        `spec:\n  itemPath: "vaults/SkyDrop-Production/items/app-secret"\n`
    );

    expect(() => validateProductionSecretsManifests({ repoRoot })).not.toThrow();
  });

  it('rejects production manifests that reference the development vault', () => {
    const repoRoot = createTempRepo();
    const manifestDir = join(repoRoot, 'infrastructure/production/secrets');
    mkdirSync(manifestDir, { recursive: true });
    writeFileSync(
      join(manifestDir, 'app-secrets.yaml'),
      `apiVersion: onepassword.com/v1\n` +
        `kind: OnePasswordItem\n` +
        `metadata:\n  name: prod-secret\n` +
        `spec:\n  itemPath: "vaults/SkyDrop-Development/items/app-secret"\n`
    );

    expect(() => validateProductionSecretsManifests({ repoRoot })).toThrowError(
      SecretsValidationError
    );
  });
});
