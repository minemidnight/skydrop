import { existsSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

let cachedRoot: string | null = null;

export function getWorkspaceRoot(): string {
  if (cachedRoot) {
    return cachedRoot;
  }

  const startingDir = process.cwd();
  const marker = 'pnpm-workspace.yaml';
  let current = startingDir;

  while (current !== dirname(current)) {
    if (existsSync(join(current, marker))) {
      cachedRoot = current;
      return current;
    }
    current = dirname(current);
  }

  const moduleDir = dirname(fileURLToPath(import.meta.url));
  current = moduleDir;

  while (current !== dirname(current)) {
    if (existsSync(join(current, marker))) {
      cachedRoot = current;
      return current;
    }
    current = dirname(current);
  }

  throw new Error(
    'Unable to locate workspace root. Run the CLI from within the repository.'
  );
}

export function resolveFromRoot(...segments: string[]): string {
  return resolve(getWorkspaceRoot(), ...segments);
}
