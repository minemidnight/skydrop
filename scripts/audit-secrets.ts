#!/usr/bin/env tsx

/**
 * Secret Audit Script
 * Scans the codebase for potential hardcoded secrets and credentials
 */

import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';

import chalk from 'chalk';

interface SecretMatch {
  file: string;
  line: number;
  content: string;
  pattern: string;
  severity: 'high' | 'medium' | 'low';
}

// Patterns to detect potential secrets
const SECRET_PATTERNS = [
  // High severity - likely secrets
  {
    pattern: /password\s*[:=]\s*["'][^"']{8,}["']/gi,
    name: 'Password',
    severity: 'high' as const,
  },
  {
    pattern: /secret\s*[:=]\s*["'][^"']{16,}["']/gi,
    name: 'Secret',
    severity: 'high' as const,
  },
  {
    pattern: /api[_-]?key\s*[:=]\s*["'][^"']{16,}["']/gi,
    name: 'API Key',
    severity: 'high' as const,
  },
  {
    pattern: /token\s*[:=]\s*["'][^"']{20,}["']/gi,
    name: 'Token',
    severity: 'high' as const,
  },
  {
    pattern: /private[_-]?key\s*[:=]\s*["'][^"']{32,}["']/gi,
    name: 'Private Key',
    severity: 'high' as const,
  },

  // Medium severity - potential secrets
  {
    pattern: /database[_-]?url\s*[:=]\s*["']postgresql:\/\/[^"']+["']/gi,
    name: 'Database URL',
    severity: 'medium' as const,
  },
  {
    pattern: /mongodb:\/\/[^"'\s]+/gi,
    name: 'MongoDB URL',
    severity: 'medium' as const,
  },
  {
    pattern: /redis:\/\/[^"'\s]+/gi,
    name: 'Redis URL',
    severity: 'medium' as const,
  },

  // Low severity - environment variables that might contain secrets
  {
    pattern: /process\.env\.[A-Z_]*(?:PASSWORD|SECRET|KEY|TOKEN)[A-Z_]*/gi,
    name: 'Env Variable',
    severity: 'low' as const,
  },
];

// Files and directories to exclude
const EXCLUDE_PATTERNS = [
  /node_modules/,
  /\.git/,
  /\.next/,
  /dist/,
  /build/,
  /coverage/,
  /\.turbo/,
  /\.env\.example/,
  /audit-secrets\.ts/, // This file itself
];

// File extensions to scan
const INCLUDE_EXTENSIONS = [
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.json',
  '.yaml',
  '.yml',
  '.env',
];

class SecretAuditor {
  private matches: SecretMatch[] = [];
  private scannedFiles = 0;

  async audit(rootDir: string): Promise<void> {
    console.log(chalk.blue('🔍 Starting secret audit...'));
    console.log(chalk.gray(`Scanning directory: ${rootDir}`));

    await this.scanDirectory(rootDir);

    console.log(
      chalk.blue(`\n📊 Audit complete. Scanned ${this.scannedFiles} files.`)
    );
    this.reportResults();
  }

  private async scanDirectory(dir: string): Promise<void> {
    const entries = readdirSync(dir);

    for (const entry of entries) {
      const fullPath = join(dir, entry);
      const relativePath = relative(process.cwd(), fullPath);

      // Skip excluded patterns
      if (EXCLUDE_PATTERNS.some(pattern => pattern.test(relativePath))) {
        continue;
      }

      const stat = statSync(fullPath);

      if (stat.isDirectory()) {
        await this.scanDirectory(fullPath);
      } else if (stat.isFile()) {
        await this.scanFile(fullPath);
      }
    }
  }

  private async scanFile(filePath: string): Promise<void> {
    const relativePath = relative(process.cwd(), filePath);

    // Check file extension
    const hasValidExtension = INCLUDE_EXTENSIONS.some(ext =>
      filePath.endsWith(ext)
    );
    if (!hasValidExtension) {
      return;
    }

    this.scannedFiles++;

    try {
      const content = readFileSync(filePath, 'utf8');
      const lines = content.split('\n');

      for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
        const line = lines[lineIndex];

        for (const { pattern, name, severity } of SECRET_PATTERNS) {
          const matches = line.matchAll(pattern);

          for (const match of matches) {
            // Skip obvious false positives
            if (this.isFalsePositive(match[0], relativePath)) {
              continue;
            }

            this.matches.push({
              file: relativePath,
              line: lineIndex + 1,
              content: line.trim(),
              pattern: name,
              severity,
            });
          }
        }
      }
    } catch {
      console.warn(chalk.yellow(`⚠️  Could not read file: ${relativePath}`));
    }
  }

  private isFalsePositive(match: string, filePath: string): boolean {
    // Skip example files
    if (filePath.includes('example') || filePath.includes('template')) {
      return true;
    }

    // Skip test files with obvious test data
    if (filePath.includes('test') || filePath.includes('spec')) {
      if (
        match.includes('test') ||
        match.includes('example') ||
        match.includes('changeme')
      ) {
        return true;
      }
    }

    // Skip documentation
    if (filePath.includes('docs/') || filePath.endsWith('.md')) {
      return true;
    }

    // Skip obvious placeholders
    const placeholders = [
      'changeme',
      'your-',
      'example',
      'placeholder',
      'xxx',
      '***',
    ];
    if (
      placeholders.some(placeholder =>
        match.toLowerCase().includes(placeholder)
      )
    ) {
      return true;
    }

    return false;
  }

  private reportResults(): void {
    if (this.matches.length === 0) {
      console.log(chalk.green('✅ No potential secrets found!'));
      return;
    }

    // Group by severity
    const high = this.matches.filter(m => m.severity === 'high');
    const medium = this.matches.filter(m => m.severity === 'medium');
    const low = this.matches.filter(m => m.severity === 'low');

    console.log(
      chalk.red(`\n🚨 Found ${this.matches.length} potential secrets:`)
    );
    console.log(chalk.red(`   High: ${high.length}`));
    console.log(chalk.yellow(`   Medium: ${medium.length}`));
    console.log(chalk.blue(`   Low: ${low.length}`));

    // Report high severity first
    if (high.length > 0) {
      console.log(chalk.red.bold('\n🔴 HIGH SEVERITY:'));
      this.reportMatches(high);
    }

    if (medium.length > 0) {
      console.log(chalk.yellow.bold('\n🟡 MEDIUM SEVERITY:'));
      this.reportMatches(medium);
    }

    if (low.length > 0) {
      console.log(chalk.blue.bold('\n🔵 LOW SEVERITY:'));
      this.reportMatches(low);
    }

    console.log(chalk.cyan('\n💡 Recommendations:'));
    console.log('1. Move hardcoded secrets to 1Password vault');
    console.log('2. Use environment variables for configuration');
    console.log('3. Add sensitive files to .gitignore');
    console.log('4. Use the secrets CLI: sd secrets env');

    // Exit with error code if high severity issues found
    if (high.length > 0) {
      process.exit(1);
    }
  }

  private reportMatches(matches: SecretMatch[]): void {
    for (const match of matches) {
      console.log(`  ${chalk.cyan(match.file)}:${chalk.yellow(match.line)}`);
      console.log(`    Pattern: ${match.pattern}`);
      console.log(`    Content: ${chalk.gray(match.content)}`);
      console.log('');
    }
  }
}

// Run the audit
async function main() {
  const auditor = new SecretAuditor();
  await auditor.audit(process.cwd());
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(error => {
    console.error(chalk.red('❌ Audit failed:'), error);
    process.exit(1);
  });
}
