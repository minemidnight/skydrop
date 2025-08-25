#!/usr/bin/env node

/**
 * SkyDrop Infrastructure CLI
 * Single pane of glass for managing the entire infrastructure
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

import chalk from 'chalk';
import { program } from 'commander';

// Import commands
import { clusterCommand } from './commands/cluster.js';
import { deployCommand } from './commands/deploy.js';
import { docsCommand } from './commands/docs.js';
import { logsCommand } from './commands/logs.js';
import { resetCommand } from './commands/reset.js';
import { createSecretsCommand } from './commands/secrets.js';
import { setupCommand } from './commands/setup.js';
import { statusCommand } from './commands/status.js';
import { createTokenCommand } from './commands/token.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read package.json for version
const packageJson = JSON.parse(
  readFileSync(join(__dirname, '..', 'package.json'), 'utf8')
);

// Configure main program
program
  .name('skydrop')
  .alias('sd')
  .description('🚀 SkyDrop Infrastructure Management CLI')
  .version(packageJson.version)
  .configureOutput({
    outputError: (str, write) => write(chalk.red(str)),
  });

// Welcome message for help
program.on('--help', () => {
  console.log('');
  console.log(chalk.blue.bold('🚀 SkyDrop Infrastructure CLI'));
  console.log('');
  console.log(chalk.cyan('Quick Start:'));
  console.log(
    chalk.gray('  skydrop setup     # Complete local development setup')
  );
  console.log(chalk.gray('  skydrop status    # Check system health'));
  console.log(chalk.gray('  skydrop deploy    # Deploy to cluster'));
  console.log('');
  console.log(chalk.cyan('Access your app:'));
  console.log(chalk.blue('  https://app.local.skydrop.zone'));
  console.log(chalk.blue('  https://admin.local.skydrop.zone'));
  console.log(chalk.blue('  https://traefik.local.skydrop.zone'));
  console.log('');
  console.log(
    chalk.yellow('💡 Use --help on any command for detailed options')
  );
  console.log('');
});

// Register commands
setupCommand(program);
statusCommand(program);
clusterCommand(program);
deployCommand(program);
logsCommand(program);
docsCommand(program);
program.addCommand(createTokenCommand());
resetCommand(program);
program.addCommand(createSecretsCommand());

// Handle unknown commands
program.on('command:*', operands => {
  console.error(chalk.red(`Unknown command: ${operands[0]}`));
  console.log(chalk.yellow('Run "skydrop --help" to see available commands'));
  process.exit(1);
});

// Parse arguments
program.parse();

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
