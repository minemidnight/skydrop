import { Command } from 'commander';
import chalk from 'chalk';
import { execa } from 'execa';

export function docsCommand(program: Command) {
  program
    .command('docs')
    .alias('help-docs')
    .description('📚 Open documentation and help resources')
    .option('-l, --local', 'Open local documentation')
    .option('-w, --web', 'Open web documentation')
    .action(async options => {
      try {
        console.log(chalk.blue.bold('\n📚 SkyDrop Documentation\n'));

        if (options.local) {
          await openLocalDocs();
        } else if (options.web) {
          await openWebDocs();
        } else {
          displayDocumentationMenu();
        }
      } catch (error) {
        console.error(
          chalk.red('❌ Failed to open documentation:'),
          (error as Error).message
        );
        process.exit(1);
      }
    });
}

async function openLocalDocs(): Promise<void> {
  const docPaths = [
    'README.md',
    'docs/',
    'infrastructure/README.md',
    'infrastructure/docs/',
  ];

  console.log(chalk.cyan('📁 Local Documentation:\n'));

  for (const path of docPaths) {
    try {
      await execa('ls', ['-la', path], { stdio: 'pipe' });
      console.log(chalk.green(`✅ ${path}`));
    } catch {
      console.log(chalk.gray(`⚪ ${path} (not found)`));
    }
  }

  console.log(chalk.yellow('\n💡 Open files with your preferred editor or:'));
  console.log(chalk.gray('  • cat README.md'));
  console.log(chalk.gray('  • ls docs/'));
  console.log(chalk.gray('  • code . (VS Code)'));
}

async function openWebDocs(): Promise<void> {
  const urls = [
    'https://kubernetes.io/docs/',
    'https://k3d.io/',
    'https://traefik.io/docs/',
    'https://nextjs.org/docs',
  ];

  console.log(chalk.cyan('🌐 Opening web documentation...\n'));

  for (const url of urls) {
    try {
      if (process.platform === 'darwin') {
        await execa('open', [url], { stdio: 'pipe' });
      } else if (process.platform === 'linux') {
        await execa('xdg-open', [url], { stdio: 'pipe' });
      } else if (process.platform === 'win32') {
        await execa('start', [url], { stdio: 'pipe' });
      }
      console.log(chalk.green(`✅ Opened: ${url}`));
    } catch {
      console.log(chalk.yellow(`⚠️  Could not open: ${url}`));
    }
  }
}

function displayDocumentationMenu(): void {
  console.log(chalk.cyan('📖 Available Documentation:\n'));

  console.log(chalk.blue('🏗️  Infrastructure:'));
  console.log(chalk.gray('  • README.md                 - Project overview'));
  console.log(
    chalk.gray('  • infrastructure/README.md  - Infrastructure setup')
  );
  console.log(chalk.gray('  • infrastructure/docs/      - Detailed guides'));

  console.log(chalk.blue('\n🔧 CLI Commands:'));
  console.log(chalk.gray('  • skydrop --help            - All commands'));
  console.log(
    chalk.gray('  • skydrop <command> --help  - Command-specific help')
  );

  console.log(chalk.blue('\n🌐 Web Resources:'));
  console.log(chalk.gray('  • Kubernetes: https://kubernetes.io/docs/'));
  console.log(chalk.gray('  • k3d: https://k3d.io/'));
  console.log(chalk.gray('  • Traefik: https://traefik.io/docs/'));
  console.log(chalk.gray('  • Next.js: https://nextjs.org/docs'));

  console.log(chalk.yellow('\n💡 Quick Actions:'));
  console.log(chalk.gray('  • skydrop docs --local      - Show local docs'));
  console.log(chalk.gray('  • skydrop docs --web        - Open web docs'));
  console.log(
    chalk.gray('  • skydrop status            - Check system health')
  );
  console.log(chalk.gray('  • skydrop setup --help      - Setup options'));

  console.log(chalk.green('\n✨ Need help? Run any command with --help!\n'));
}
