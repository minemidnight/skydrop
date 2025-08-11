import { Command } from 'commander';
import chalk from 'chalk';
import { execa } from 'execa';
import { existsSync } from 'fs';

interface StatusResult {
  component: string;
  status: 'healthy' | 'warning' | 'error' | 'unknown';
  message: string;
  details?: string[];
}

export function statusCommand(program: Command) {
  program
    .command('status')
    .alias('health')
    .description('🔍 Check infrastructure health')
    .option('-v, --verbose', 'Show detailed information')
    .option('-j, --json', 'Output in JSON format')
    .action(async options => {
      try {
        const results = await performHealthCheck(options.verbose);

        if (options.json) {
          console.log(JSON.stringify(results, null, 2));
          return;
        }

        displayResults(results);
        displaySummary(results);
      } catch (error) {
        console.error(
          chalk.red('❌ Status check failed:'),
          (error as Error).message
        );
        process.exit(1);
      }
    });
}

async function performHealthCheck(_verbose: boolean): Promise<StatusResult[]> {
  const results: StatusResult[] = [];

  console.log(chalk.blue.bold('\n🔍 SkyDrop Infrastructure Status\n'));

  // Check prerequisites
  results.push(await checkPrerequisites());

  // Check cluster
  results.push(await checkCluster());

  // Check certificates
  results.push(await checkCertificates());

  // Check hosts file
  results.push(await checkHostsFile());

  // Check applications (only if cluster exists)
  const clusterHealthy =
    results.find(r => r.component === 'k3d Cluster')?.status === 'healthy';
  if (clusterHealthy) {
    results.push(...(await checkApplications()));
    results.push(await checkIngress());
    results.push(await checkStorage());
  }

  return results;
}

async function checkPrerequisites(): Promise<StatusResult> {
  const tools = [
    { name: 'docker', cmd: ['--version'] },
    { name: 'kubectl', cmd: ['version', '--client'] },
    { name: 'k3d', cmd: ['version'] },
    { name: 'mkcert', cmd: ['-version'] },
  ];

  const missing: string[] = [];

  for (const tool of tools) {
    try {
      await execa(tool.name, tool.cmd, { stdio: 'pipe' });
    } catch {
      missing.push(tool.name);
    }
  }

  if (missing.length === 0) {
    return {
      component: 'Prerequisites',
      status: 'healthy',
      message: 'All required tools installed',
    };
  } else {
    return {
      component: 'Prerequisites',
      status: 'error',
      message: `Missing: ${missing.join(', ')}`,
      details: ['Run: skydrop setup'],
    };
  }
}

async function checkCluster(): Promise<StatusResult> {
  try {
    await execa('k3d', ['cluster', 'get', 'skydrop'], { stdio: 'pipe' });

    const { stdout } = await execa(
      'kubectl',
      ['get', 'nodes', '--no-headers'],
      { stdio: 'pipe' }
    );
    const nodes = stdout
      .trim()
      .split('\n')
      .filter(n => n.trim());
    const readyNodes = nodes.filter(node => node.includes(' Ready '));

    if (readyNodes.length === nodes.length && nodes.length > 0) {
      return {
        component: 'k3d Cluster',
        status: 'healthy',
        message: `${readyNodes.length} nodes ready`,
        details: nodes.map(
          node => `  ${node.split(/\\s+/).slice(0, 2).join(' ')}`
        ),
      };
    } else {
      return {
        component: 'k3d Cluster',
        status: 'warning',
        message: `${readyNodes.length}/${nodes.length} nodes ready`,
      };
    }
  } catch {
    return {
      component: 'k3d Cluster',
      status: 'error',
      message: 'Cluster not found',
      details: ['Run: skydrop setup'],
    };
  }
}

async function checkCertificates(): Promise<StatusResult> {
  const certPath = 'infrastructure/local/certs/tls.crt';

  if (!existsSync(certPath)) {
    return {
      component: 'SSL Certificates',
      status: 'error',
      message: 'Certificates not found',
      details: ['Run: skydrop setup'],
    };
  }

  try {
    const { stdout } = await execa(
      'openssl',
      ['x509', '-in', certPath, '-enddate', '-noout'],
      { stdio: 'pipe' }
    );

    const expiryMatch = stdout.match(/notAfter=(.+)/);
    if (expiryMatch && expiryMatch[1]) {
      const expiryDate = new Date(expiryMatch[1]);
      const daysUntilExpiry = Math.ceil(
        (expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );

      if (daysUntilExpiry > 7) {
        return {
          component: 'SSL Certificates',
          status: 'healthy',
          message: `Valid for ${daysUntilExpiry} days`,
        };
      } else {
        return {
          component: 'SSL Certificates',
          status: 'warning',
          message: `Expires in ${daysUntilExpiry} days`,
        };
      }
    }
  } catch {
    // Continue with basic check
  }

  return {
    component: 'SSL Certificates',
    status: 'healthy',
    message: 'Certificates present',
  };
}

async function checkHostsFile(): Promise<StatusResult> {
  try {
    const { stdout } = await execa('cat', ['/etc/hosts'], { stdio: 'pipe' });
    const domains = [
      'app.local.skydrop.zone',
      'admin.local.skydrop.zone',
      'traefik.local.skydrop.zone',
    ];

    const missingDomains = domains.filter(domain => !stdout.includes(domain));

    if (missingDomains.length === 0) {
      return {
        component: 'Hosts File',
        status: 'healthy',
        message: 'All domains configured',
      };
    } else {
      return {
        component: 'Hosts File',
        status: 'warning',
        message: `${missingDomains.length} domains missing`,
        details: missingDomains.map(d => `Missing: ${d}`),
      };
    }
  } catch {
    return {
      component: 'Hosts File',
      status: 'error',
      message: 'Could not read hosts file',
    };
  }
}

async function checkApplications(): Promise<StatusResult[]> {
  const results: StatusResult[] = [];

  try {
    const { stdout } = await execa(
      'kubectl',
      [
        'get',
        'pods',
        '-n',
        'skydrop',
        '-o',
        'custom-columns=NAME:.metadata.name,STATUS:.status.phase,READY:.status.containerStatuses[0].ready',
      ],
      { stdio: 'pipe' }
    );

    const lines = stdout.trim().split('\n').slice(1);
    const apps = [
      { name: 'postgres', label: 'postgresql' },
      { name: 'skydrop-app', label: 'skydrop-app' },
      { name: 'traefik', label: 'traefik' },
    ];

    for (const app of apps) {
      const appPods = lines.filter(line => line.includes(app.name));

      if (appPods.length === 0) {
        results.push({
          component: app.name,
          status: 'error',
          message: 'No pods found',
          details: ['Run: skydrop deploy'],
        });
        continue;
      }

      const runningPods = appPods.filter(
        line => line.includes('Running') && line.includes('true')
      );

      if (runningPods.length === appPods.length) {
        results.push({
          component: app.name,
          status: 'healthy',
          message: `${runningPods.length}/${appPods.length} pods running`,
        });
      } else {
        results.push({
          component: app.name,
          status: 'warning',
          message: `${runningPods.length}/${appPods.length} pods running`,
        });
      }
    }
  } catch {
    results.push({
      component: 'Applications',
      status: 'error',
      message: 'Could not check pod status',
    });
  }

  return results;
}

async function checkIngress(): Promise<StatusResult> {
  try {
    await execa(
      'kubectl',
      ['get', 'ingress', 'skydrop-ingress', '-n', 'skydrop'],
      { stdio: 'pipe' }
    );

    // Test connectivity
    const testUrls = ['https://app.local.skydrop.zone'];
    let accessible = 0;

    for (const url of testUrls) {
      try {
        await execa('curl', ['-k', '-s', '--connect-timeout', '3', url], {
          stdio: 'pipe',
        });
        accessible++;
      } catch {
        // URL not accessible
      }
    }

    if (accessible === testUrls.length) {
      return {
        component: 'Ingress & Routing',
        status: 'healthy',
        message: 'All endpoints accessible',
      };
    } else {
      return {
        component: 'Ingress & Routing',
        status: 'warning',
        message: `${accessible}/${testUrls.length} endpoints accessible`,
      };
    }
  } catch {
    return {
      component: 'Ingress & Routing',
      status: 'error',
      message: 'Ingress not found',
    };
  }
}

async function checkStorage(): Promise<StatusResult> {
  try {
    const { stdout } = await execa(
      'kubectl',
      [
        'get',
        'pvc',
        '-n',
        'skydrop',
        '-o',
        'custom-columns=NAME:.metadata.name,STATUS:.status.phase',
      ],
      { stdio: 'pipe' }
    );

    const lines = stdout.trim().split('\\n').slice(1);
    const boundPVCs = lines.filter(line => line.includes('Bound'));

    if (lines.length === 0) {
      return {
        component: 'Storage',
        status: 'warning',
        message: 'No persistent volumes found',
      };
    }

    if (boundPVCs.length === lines.length) {
      return {
        component: 'Storage',
        status: 'healthy',
        message: `${boundPVCs.length} PVCs bound`,
      };
    } else {
      return {
        component: 'Storage',
        status: 'warning',
        message: `${boundPVCs.length}/${lines.length} PVCs bound`,
      };
    }
  } catch {
    return {
      component: 'Storage',
      status: 'error',
      message: 'Could not check storage',
    };
  }
}

function displayResults(results: StatusResult[]): void {
  console.log(chalk.cyan('📊 Component Status:\\n'));

  for (const result of results) {
    const icon = getStatusIcon(result.status);
    const color = getStatusColor(result.status);

    console.log(
      color(`${icon} ${result.component.padEnd(20)} ${result.message}`)
    );

    if (result.details) {
      result.details.forEach(detail => {
        console.log(chalk.gray(`   ${detail}`));
      });
    }
  }
  console.log();
}

function displaySummary(results: StatusResult[]): void {
  const healthy = results.filter(r => r.status === 'healthy').length;
  const warning = results.filter(r => r.status === 'warning').length;
  const error = results.filter(r => r.status === 'error').length;
  const total = results.length;

  console.log(chalk.cyan('📈 Summary:'));
  console.log(chalk.green(`  ✅ Healthy: ${healthy}/${total}`));

  if (warning > 0) {
    console.log(chalk.yellow(`  ⚠️  Warnings: ${warning}/${total}`));
  }

  if (error > 0) {
    console.log(chalk.red(`  ❌ Errors: ${error}/${total}`));
  }

  console.log();

  if (error === 0 && warning === 0) {
    console.log(chalk.green.bold('🎉 All systems operational!\\n'));
    console.log(chalk.cyan('🌐 Access your applications:'));
    console.log(chalk.blue('  • App:     https://app.local.skydrop.zone'));
    console.log(chalk.blue('  • Admin:   https://admin.local.skydrop.zone'));
    console.log(chalk.blue('  • Traefik: https://traefik.local.skydrop.zone'));
    console.log(chalk.gray('\\n💡 Get Headlamp token: skydrop token\\n'));
  } else if (error === 0) {
    console.log(chalk.yellow.bold('⚠️  System partially operational\\n'));
    console.log(chalk.yellow('Some components need attention.'));
  } else {
    console.log(chalk.red.bold('❌ System has critical issues\\n'));
    console.log(chalk.red('Run setup to fix issues:'));
    console.log(chalk.gray('  skydrop setup    # Complete setup'));
  }
}

function getStatusIcon(status: string): string {
  switch (status) {
    case 'healthy':
      return '✅';
    case 'warning':
      return '⚠️';
    case 'error':
      return '❌';
    default:
      return '❓';
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case 'healthy':
      return chalk.green;
    case 'warning':
      return chalk.yellow;
    case 'error':
      return chalk.red;
    default:
      return chalk.gray;
  }
}
