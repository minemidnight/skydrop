import { promises as fs } from 'node:fs';
import path from 'node:path';

interface WaitOptions {
  timeoutMs?: number;
  startTime?: number;
}

export async function waitForMagicLink(
  email: string,
  options: WaitOptions = {}
): Promise<string> {
  const logPath = process.env.E2E_API_LOG_PATH;
  if (!logPath) {
    throw new Error('E2E_API_LOG_PATH environment variable is not set.');
  }

  const resolvedLogPath = path.resolve(logPath);
  const timeoutMs = options.timeoutMs ?? 15000;
  const startedAt = options.startTime ?? Date.now();
  const lowerEmail = encodeURIComponent(email.toLowerCase());

  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    let content = '';
    try {
      content = await fs.readFile(resolvedLogPath, 'utf8');
    } catch {
      // File may not exist yet; wait and retry
    }

    if (content) {
      const lines = content.split('\n').filter(Boolean);
      for (let index = lines.length - 1; index >= 0; index -= 1) {
        const line = lines[index];
        try {
          const entry = JSON.parse(line) as {
            msg?: string;
            verificationLink?: string;
            time?: number;
          };

          if (
            entry.msg?.includes('Magic link generated for development') &&
            typeof entry.verificationLink === 'string' &&
            entry.verificationLink.includes(`email=${lowerEmail}`) &&
            (entry.time ?? startedAt) >= startedAt
          ) {
            return entry.verificationLink;
          }
        } catch {
          // Ignore non-JSON log lines
        }
      }
    }

    await new Promise(resolve => setTimeout(resolve, 250));
  }

  throw new Error(`Magic link for ${email} not found within ${timeoutMs}ms.`);
}
