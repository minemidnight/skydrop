import chalk from 'chalk';
import { Command } from 'commander';
import { execa } from 'execa';
import inquirer from 'inquirer';

interface LogsOptions {
  follow?: boolean;
  tail?: string;
  component?: string;
  all?: boolean;
}

function getK8sLabelName(componentName: string): string {
  // Map component names to their Kubernetes label names
  const labelMap: Record<string, string> = {
    postgres: 'postgresql',
    'skydrop-app': 'skydrop-app',
    traefik: 'traefik',
  };

  return labelMap[componentName] ?? componentName;
}

function formatLogLine(line: string): string {
  // Add color coding based on log level
  if (line.includes('ERROR') || line.includes('error')) {
    return chalk.red(line);
  } else if (line.includes('WARN') || line.includes('warn')) {
    return chalk.yellow(line);
  } else if (line.includes('INFO') || line.includes('info')) {
    return chalk.cyan(line);
  } else if (line.includes('DEBUG') || line.includes('debug')) {
    return chalk.gray(line);
  }

  // Default formatting
  return line;
}

async function showComponentLogs(
  component: string,
  options: LogsOptions
): Promise<void> {
  try {
    // Extract namespace if present
    const namespaceMatch = component.match(/\((.+)\)$/);
    const namespace = namespaceMatch?.[1] ?? 'skydrop';
    const componentName = namespaceMatch
      ? component.replace(/\s*\(.+\)$/, '')
      : component;

    const logArgs = [
      'logs',
      '-n',
      namespace,
      '-l',
      `app.kubernetes.io/name=${getK8sLabelName(componentName)}`,
      '--tail',
      options.tail ?? '50',
    ];

    if (options.follow) {
      logArgs.push('-f');
    }

    // Stream logs to console
    const logProcess = execa('kubectl', logArgs);

    if (logProcess.stdout) {
      logProcess.stdout.on('data', data => {
        const lines = data.toString().split('\n');
        for (const line of lines) {
          if (line.trim()) {
            console.log(formatLogLine(line));
          }
        }
      });
    }

    if (logProcess.stderr) {
      logProcess.stderr.on('data', data => {
        console.error(chalk.red(data.toString()));
      });
    }

    await logProcess;
  } catch (error) {
    throw new Error(
      `Failed to get logs for ${component}: ${(error as Error).message}`
    );
  }
}

async function getAvailableComponents(
  allNamespaces: boolean
): Promise<string[]> {
  try {
    const namespaceArgs = allNamespaces
      ? ['--all-namespaces']
      : ['-n', 'skydrop'];

    const { stdout } = await execa(
      'kubectl',
      [
        'get',
        'pods',
        ...namespaceArgs,
        '-o',
        'custom-columns=NAME:.metadata.name,NAMESPACE:.metadata.namespace',
      ],
      { stdio: 'pipe' }
    );

    const lines = stdout.trim().split('\n').slice(1); // Skip header
    const components: string[] = [];

    for (const line of lines) {
      const [podName, namespace] = line.split(/\s+/);

      if (podName && namespace) {
        // Extract component name from pod name
        let componentName = podName;

        // Remove random suffixes from deployment pods
        componentName = componentName.replace(
          /-[a-f0-9]{8,10}-[a-z0-9]{5}$/,
          ''
        );
        componentName = componentName.replace(/-[0-9]+$/, ''); // StatefulSet pods

        const displayName = allNamespaces
          ? `${componentName} (${namespace})`
          : componentName;

        if (!components.includes(displayName)) {
          components.push(displayName);
        }
      }
    }

    return components.sort();
  } catch {
    return [];
  }
}

async function showAllLogs(
  components: string[],
  options: LogsOptions
): Promise<void> {
  if (options.follow) {
    // Use kubectl to follow all logs
    const logProcess = execa('kubectl', [
      'logs',
      '-n',
      'skydrop',
      '--all-containers=true',
      '--follow',
      '--tail',
      options.tail ?? '50',
      '--selector',
      'app.kubernetes.io/part-of=skydrop',
    ]);

    if (logProcess.stdout) {
      logProcess.stdout.on('data', data => {
        const lines = data.toString().split('\n');
        for (const line of lines) {
          if (line.trim()) {
            console.log(formatLogLine(line));
          }
        }
      });
    }

    await logProcess;
  } else {
    // Show recent logs from each component
    for (const component of components) {
      try {
        await showComponentLogs(component, { ...options, follow: false });
      } catch {
        // Error is handled in showComponentLogs
      }
    }
  }
}

async function showLogs(options: LogsOptions): Promise<void> {
  // Check if cluster is accessible
  try {
    await execa('kubectl', ['cluster-info'], { stdio: 'pipe' });
  } catch {
    throw new Error(
      'Cluster is not accessible. Run "skydrop cluster start" first.'
    );
  }

  if (options.component) {
    await showComponentLogs(options.component, options);
    return;
  }

  // Interactive component selection
  const components = await getAvailableComponents(options.all ?? false);

  if (components.length === 0) {
    return;
  }

  let selectedComponent: string;

  if (components.length === 1) {
    const firstComponent = components[0];
    if (!firstComponent) {
      return;
    }
    selectedComponent = firstComponent;
  } else {
    const { component } = await inquirer.prompt([
      {
        type: 'list',
        name: 'component',
        message: 'Select component to view logs:',
        choices: [
          { name: '🔄 All components', value: 'all' },
          ...components.map(comp => ({ name: `📦 ${comp}`, value: comp })),
        ],
      },
    ]);

    selectedComponent = component;
  }

  if (selectedComponent === 'all') {
    await showAllLogs(components, options);
  } else {
    await showComponentLogs(selectedComponent, options);
  }
}

export function logsCommand(program: Command) {
  program
    .command('logs')
    .description('📄 View application logs')
    .option('-f, --follow', 'Follow log output (stream)')
    .option('-t, --tail <string>', 'Number of lines to show from end', '50')
    .option('-c, --component <name>', 'Show logs for specific component')
    .option('-a, --all', 'Show logs from all namespaces')
    .action(async (options: LogsOptions) => {
      try {
        await showLogs(options);
      } catch {
        process.exit(1);
      }
    });
}
