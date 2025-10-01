import { createRequire } from 'node:module';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);

type MutableEnv = NodeJS.ProcessEnv & {
  PRISMA_CLIENT_ENGINE_TYPE?: string;
  PRISMA_QUERY_ENGINE_TYPE?: string;
  PRISMA_QUERY_ENGINE_LIBRARY?: string;
  PRISMA_SCHEMA_ENGINE_BINARY?: string;
  PRISMA_FMT_BINARY?: string;
  PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING?: string;
};

function resolveEnginesDir(projectRoot: string): string | null {
  try {
    const packagePath = require.resolve('@prisma/engines/package.json', {
      paths: [projectRoot],
    });
    return dirname(packagePath);
  } catch (error) {
    console.warn('⚠️ Unable to resolve @prisma/engines package:', error);
    return null;
  }
}

export function configurePrismaEngines(
  projectRoot: string,
  targetEnv: MutableEnv = process.env
): void {
  const enginesDir = resolveEnginesDir(projectRoot);
  if (!enginesDir) {
    return;
  }

  const entries = readdirSync(enginesDir);
  const schemaEngine = entries.find(entry => entry.startsWith('schema-engine-'));
  if (schemaEngine) {
    targetEnv.PRISMA_SCHEMA_ENGINE_BINARY = join(enginesDir, schemaEngine);
  }

  const queryEngine = entries.find(
    entry => entry.startsWith('libquery_engine-') && entry.endsWith('.so.node')
  );
  if (queryEngine) {
    targetEnv.PRISMA_QUERY_ENGINE_LIBRARY = join(enginesDir, queryEngine);
    targetEnv.PRISMA_QUERY_ENGINE_TYPE = 'library';
    targetEnv.PRISMA_CLIENT_ENGINE_TYPE = 'library';
  }

  const prismaFmt = entries.find(entry => entry.startsWith('prisma-fmt-'));
  if (prismaFmt) {
    targetEnv.PRISMA_FMT_BINARY = join(enginesDir, prismaFmt);
  }

  targetEnv.PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING = '1';
}
