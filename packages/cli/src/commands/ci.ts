import { mkdir, mkdtemp, readFile, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

import { Command } from 'commander';
import { copy, remove } from 'fs-extra';
import YAML from 'yaml';

import { resolveFromRoot } from '../lib/workspace.js';
import logger from '../lib/logger.js';
import { runCommand } from '../lib/run-command.js';

interface AuditOptions {
  fix?: boolean;
  reportOnly?: boolean;
  outputDir?: string;
}

interface PublishOptions {
  environment: string;
  tag: string;
  registry?: string;
  service?: 'web' | 'api' | 'all';
  push?: boolean;
  cache?: boolean;
}

interface DeployOptions {
  environment: string;
  tag: string;
  registry?: string;
  namespace?: string;
}

interface TestOptions {
  suite?: 'all' | 'unit' | 'integration' | 'e2e';
  filter?: string;
}

interface TurboCommandOptions {
  filter?: string;
  fix?: boolean;
}

const DEFAULT_NAMESPACE = 'skydrop';

function toTurboArgs(target: string, filter?: string): string[] {
  const args = ['turbo', 'run', target, '--no-daemon'];
  if (filter) {
    args.push('--filter', filter);
  }
  return args;
}

async function runTurbo(target: string, filter?: string) {
  await runCommand(`Running ${target}`, 'pnpm', toTurboArgs(target, filter));
}

async function runQualityPipeline(options: { filter?: string; skipBuild?: boolean }) {
  await runTurbo('lint', options.filter);
  await runTurbo('typecheck', options.filter);
  await runTurbo('test', options.filter);
  if (!options.skipBuild) {
    await runTurbo('build', options.filter);
  }
}

function normaliseEnvironment(environment: string): string {
  if (environment === 'prod' || environment === 'production') {
    return 'production';
  }
  if (environment === 'local') {
    return 'local';
  }
  throw new Error(`Unsupported environment "${environment}"`);
}

function createImageName(baseRegistry: string | undefined, service: 'web' | 'api'): string {
  const registry = baseRegistry?.replace(/\/$/, '') ?? 'ghcr.io/skydrop';
  return `${registry}/skydrop-${service}`;
}

async function runAudit(options: AuditOptions) {
  const outputDir = resolveFromRoot(options.outputDir ?? '.');
  await mkdir(outputDir, { recursive: true });

  if (options.fix) {
    await runCommand('Running pnpm audit --fix', 'pnpm', ['audit', '--fix']);
    return;
  }

  const npmAudit = await runCommand(
    'Collecting npm audit report',
    'pnpm',
    ['audit', '--json'],
    { captureOutput: true, allowFailure: true }
  );

  if (npmAudit.stdout) {
    const npmAuditPayload =
      typeof npmAudit.stdout === 'string'
        ? npmAudit.stdout
        : JSON.stringify(npmAudit.stdout, null, 2);
    await writeFile(join(outputDir, 'npm-audit.json'), npmAuditPayload, 'utf8');
  }

  const auditCi = await runCommand(
    'Running audit-ci',
    'pnpm',
    ['exec', 'audit-ci', '--config', 'audit-ci.json', '--json'],
    { captureOutput: true, allowFailure: true }
  );

  if (auditCi.stdout) {
    const auditCiPayload =
      typeof auditCi.stdout === 'string'
        ? auditCi.stdout
        : JSON.stringify(auditCi.stdout, null, 2);
    await writeFile(
      join(outputDir, 'audit-results.json'),
      auditCiPayload,
      'utf8'
    );
  }

  const hasIssues = (npmAudit.exitCode ?? 0) !== 0 || (auditCi.exitCode ?? 0) !== 0;

  if (hasIssues && !options.reportOnly) {
    throw new Error('Security audit detected vulnerabilities.');
  }

  if (hasIssues) {
    logger.warn('Security audit completed with findings (report-only mode).');
  } else {
    logger.info('Security audit passed with no blocking findings.');
  }
}

async function runPublishImages(options: PublishOptions) {
  const args = [
    'exec',
    'tsx',
    'infrastructure/scripts/build-images.ts',
    options.environment,
    '--service',
    options.service ?? 'all',
  ];

  if (options.registry) {
    args.push('--registry', options.registry);
  }

  args.push('--tag', options.tag);

  if (options.push) {
    args.push('--push');
  }

  if (options.cache === false) {
    args.push('--no-cache');
  }

  await runCommand('Building container images', 'pnpm', args);
}

async function runDeployManifests(options: DeployOptions) {
  const environmentDir = normaliseEnvironment(options.environment);
  const tempDir = await mkdtemp(join(tmpdir(), 'domavia-kustomize-'));
  const sourcePath = resolveFromRoot('infrastructure', environmentDir);
  const tempPath = join(tempDir, environmentDir);

  try {
    await copy(sourcePath, tempPath);

    const kustomizeFile = join(tempPath, 'kustomization.yaml');
    const content = await readFile(kustomizeFile, 'utf8');
    const parsed = YAML.parse(content);

    if (!Array.isArray(parsed.images)) {
      throw new Error('Kustomization file must define an images array.');
    }

    parsed.images = parsed.images.map((image: Record<string, string>) => {
      const baseName = image.name;
      if (!baseName) {
        return image;
      }

      let service: 'web' | 'api' | null = null;
      if (baseName.includes('skydrop-web')) {
        service = 'web';
      } else if (baseName.includes('skydrop-api')) {
        service = 'api';
      }

      if (!service) {
        return image;
      }

      const newName = createImageName(options.registry, service);
      return {
        ...image,
        newName,
        newTag: options.tag,
      };
    });

    await writeFile(kustomizeFile, YAML.stringify(parsed));

    await runCommand(
      `Applying Kubernetes manifests for ${environmentDir}`,
      'kubectl',
      ['apply', '-k', tempPath]
    );

    const namespace = options.namespace ?? DEFAULT_NAMESPACE;

    for (const deployment of ['skydrop-web', 'skydrop-api']) {
      await runCommand(
        `Waiting for ${deployment} rollout`,
        'kubectl',
        ['rollout', 'status', `deployment/${deployment}`, '-n', namespace, '--timeout=5m']
      );
    }
  } finally {
    await remove(tempDir);
  }
}

export function registerCiCommand(program: Command) {
  const ci = program
    .command('ci')
    .description('Domavia CI/CD and developer automation commands');

  ci
    .command('bootstrap')
    .description('Install repository dependencies with pnpm')
    .option('--no-frozen', 'Allow lockfile updates during install')
    .option('--ignore-scripts', 'Skip lifecycle scripts during install')
    .action(async (options: { frozen?: boolean; ignoreScripts?: boolean }) => {
      await runCommand('Enabling Corepack', 'corepack', ['enable']);
      const args = ['install'];
      if (options.frozen !== false) {
        args.push('--frozen-lockfile');
      }
      if (options.ignoreScripts) {
        args.push('--ignore-scripts');
      }
      await runCommand('Installing dependencies', 'pnpm', args);
    });

  ci
    .command('lint')
    .description('Run lint checks through Turbo')
    .option('--filter <pattern>', 'Turbo filter pattern')
    .option('--fix', 'Automatically fix lint issues where possible')
    .action(async (options: TurboCommandOptions) => {
      if (options.fix) {
        await runCommand('Running ESLint with --fix', 'pnpm', [
          'exec',
          'eslint',
          '.',
          '--fix',
        ]);
        return;
      }

      await runTurbo('lint', options.filter);
    });

  ci
    .command('typecheck')
    .description('Run TypeScript type checks')
    .option('--filter <pattern>', 'Turbo filter pattern')
    .action(async (options: TurboCommandOptions) => {
      await runTurbo('typecheck', options.filter);
    });

  ci
    .command('test')
    .description('Execute automated tests')
    .option('--suite <suite>', 'Specify test suite (unit|integration|e2e|all)', 'all')
    .option('--filter <pattern>', 'Turbo filter pattern')
    .action(async (options: TestOptions & TurboCommandOptions) => {
      const allowedSuites: TestOptions['suite'][] = ['all', 'unit', 'integration', 'e2e'];
      if (options.suite && !allowedSuites.includes(options.suite)) {
        throw new Error(
          `Invalid suite "${options.suite}". Expected one of ${allowedSuites.join(', ')}`
        );
      }

      const target = options.suite && options.suite !== 'all' ? `test:${options.suite}` : 'test';
      await runTurbo(target, options.filter);
    });

  ci
    .command('build')
    .description('Build all packages and applications')
    .option('--filter <pattern>', 'Turbo filter pattern')
    .action(async (options: TurboCommandOptions) => {
      await runTurbo('build', options.filter);
    });

  ci
    .command('format')
    .description('Run Prettier across the repository')
    .option('--check', 'Run Prettier in check mode instead of write mode')
    .action(async (options: { check?: boolean }) => {
      const mode = options.check ? '--check' : '--write';
      await runCommand('Running Prettier', 'pnpm', ['prettier', mode, '.']);
    });

  ci
    .command('dev')
    .description('Start development pipelines through Turbo')
    .option('--filter <pattern>', 'Turbo filter pattern')
    .action(async (options: TurboCommandOptions) => {
      const args = ['turbo', 'run', 'dev'];
      if (options.filter) {
        args.push('--filter', options.filter);
      }
      await runCommand('Starting Turbo development pipelines', 'pnpm', args);
    });

  ci
    .command('quality')
    .description('Run lint, typecheck, test, and build in sequence')
    .option('--filter <pattern>', 'Turbo filter pattern')
    .option('--skip-build', 'Skip the build step')
    .action(async (options: { filter?: string; skipBuild?: boolean }) => {
      await runQualityPipeline(options);
    });

  ci
    .command('audit')
    .description('Run dependency security audits and export reports')
    .option('--fix', 'Attempt to automatically fix vulnerabilities')
    .option('--report-only', 'Do not fail when vulnerabilities are detected')
    .option('--output-dir <path>', 'Directory to store audit reports', '.ci/artifacts')
    .action(async (options: AuditOptions) => {
      await runAudit(options);
    });

  ci
    .command('publish-images')
    .description('Build (and optionally push) container images for the monorepo services')
    .requiredOption('--environment <env>', 'Target build environment (local|dev|staging|prod)')
    .requiredOption('--tag <tag>', 'Image tag to apply')
    .option('--registry <registry>', 'Container registry to publish images to')
    .option('--service <service>', 'Service to build (web|api|all)', 'all')
    .option('--push', 'Push the built images to the registry')
    .option('--no-cache', 'Disable Docker build caching')
    .action(async (options: PublishOptions) => {
      await runPublishImages(options);
    });

  ci
    .command('deploy')
    .description('Deploy manifests to a Kubernetes cluster with dynamic image tags')
    .requiredOption('--environment <env>', 'Environment to deploy (e.g. production)')
    .requiredOption('--tag <tag>', 'Image tag to deploy')
    .option('--registry <registry>', 'Container registry base (e.g. ghcr.io/my-org)')
    .option('--namespace <namespace>', 'Kubernetes namespace', DEFAULT_NAMESPACE)
    .action(async (options: DeployOptions) => {
      await runDeployManifests(options);
    });
}
