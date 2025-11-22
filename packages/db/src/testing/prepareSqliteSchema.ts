import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface PrepareSqliteSchemaOptions {
  /** Absolute path to the repository root */
  projectRoot: string;
  /** Optional override for the temporary schema output directory */
  targetDir?: string;
  /** Optional override for the Prisma client generator output */
  generatorOutput?: string;
}

const PRISMA_DIR_SEGMENTS = ['packages', 'db', 'prisma', 'schema'];
const DEFAULT_TMP_DIR_SEGMENTS = ['packages', 'db', 'prisma-test-tmp'];

/**
 * Creates a temporary Prisma schema directory that mirrors the main schema but
 * rewrites the datasource to use SQLite. The caller is responsible for
 * removing the directory when finished.
 */
export function prepareSqliteSchema({
  projectRoot,
  targetDir = join(projectRoot, ...DEFAULT_TMP_DIR_SEGMENTS),
  generatorOutput,
}: PrepareSqliteSchemaOptions): string {
  const prismaDir = join(projectRoot, ...PRISMA_DIR_SEGMENTS);

  rmSync(targetDir, { recursive: true, force: true });
  mkdirSync(targetDir, { recursive: true });

  for (const entry of readdirSync(prismaDir)) {
    if (!entry.endsWith('.prisma')) {
      continue;
    }

    const sourcePath = join(prismaDir, entry);
    const targetPath = join(targetDir, entry);

    if (entry === 'schema.prisma') {
      const content = readFileSync(sourcePath, 'utf8');
      const updated = content
        .replace(/provider\s*=\s*"postgresql"/, 'provider = "sqlite"')
        .replace(/binaryTargets\s*=\s*\[[^\]]*\]/, 'binaryTargets = ["native"]')
        .replace(
          /output\s*=\s*"[^"]+"/,
          generatorOutput ? `output = "${generatorOutput}"` : '$&'
        );

      writeFileSync(targetPath, updated, 'utf8');
      continue;
    }

    copyFileSync(sourcePath, targetPath);
  }

  return targetDir;
}
