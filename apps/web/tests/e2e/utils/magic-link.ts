import { promises as fs } from 'node:fs';
import path from 'node:path';

import { MAGIC_LINK_LOG_MESSAGE } from './fixtures';

interface WaitOptions {
  timeoutMs?: number;
  startTime?: number;
  logMessage?: string;
}

import { execSync } from 'node:child_process';

export async function waitForMagicLink(
  email: string,
  options: WaitOptions = {},
): Promise<string> {
  const logPath = process.env.E2E_API_LOG_PATH;
  const k8sNamespace = process.env.E2E_KUBERNETES_NAMESPACE;

  if (!logPath && !k8sNamespace) {
    throw new Error('Neither E2E_API_LOG_PATH nor E2E_KUBERNETES_NAMESPACE environment variable is set.');
  }

  const resolvedLogPath = logPath ? path.resolve(logPath) : null;
  const timeoutMs = options.timeoutMs ?? 15000;
  const startedAt = options.startTime ?? Date.now();
  const logMessage = options.logMessage ?? MAGIC_LINK_LOG_MESSAGE;
  const lowerEmail = encodeURIComponent(email.toLowerCase());

  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    let content = '';
    try {
      if (resolvedLogPath) {
        content = await fs.readFile(resolvedLogPath, 'utf8');
      } else if (k8sNamespace) {
        // Fetch logs from the API pod
        content = execSync(`kubectl logs -n ${k8sNamespace} -l app=api --tail=100`, { encoding: 'utf8' });
      }
    } catch {
      // File may not exist yet or kubectl failed; wait and retry
    }

    if (content) {
      const lines = content.split('\n').filter(Boolean);
      let pendingPrettyLog: { timestamp: number } | null = null;
      let latestLink: string | null = null;

      for (const line of lines) {
        const sanitizedLine = stripAnsi(line);

        const jsonEntry = parseJsonLogLine(sanitizedLine);
        if (jsonEntry) {
          if (
            typeof jsonEntry.msg === 'string' &&
            jsonEntry.msg.includes(logMessage) &&
            typeof jsonEntry.verificationLink === 'string' &&
            jsonEntry.verificationLink.includes(`email=${lowerEmail}`) &&
            (jsonEntry.time ?? startedAt) >= startedAt
          ) {
            latestLink = jsonEntry.verificationLink;
          }

          pendingPrettyLog = null;
          continue;
        }

        const prettyEntry = parsePrettyLogLine(sanitizedLine);
        if (prettyEntry?.message.includes(logMessage)) {
          pendingPrettyLog = {
            timestamp: prettyEntry.timestamp ?? startedAt,
          };
          continue;
        }

        if (pendingPrettyLog) {
          const link = extractVerificationLink(sanitizedLine);
          if (link) {
            if (link.includes(`email=${lowerEmail}`) && pendingPrettyLog.timestamp >= startedAt) {
              latestLink = link;
            }
            pendingPrettyLog = null;
            continue;
          }

          if (!sanitizedLine.startsWith(' ') && !sanitizedLine.startsWith('\t')) {
            pendingPrettyLog = null;
          }
        }
      }

      if (latestLink) {
        return latestLink;
      }
    }

    await new Promise(resolve => setTimeout(resolve, 1000)); // Poll every 1s for k8s to avoid spamming
  }

  throw new Error(`Magic link for ${email} not found within ${timeoutMs}ms.`);
}

const ANSI_PATTERN = /\u001B\[[0-9;?]*[ -\/]*[@-~]/g;

function stripAnsi(value: string): string {
  return value.replace(ANSI_PATTERN, '');
}

function parseJsonLogLine(line: string):
  | {
      msg?: string;
      verificationLink?: string;
      time?: number;
    }
  | null {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

function parsePrettyLogLine(line: string):
  | {
      timestamp: number | null;
      message: string;
    }
  | null {
  const match = line.match(
    /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)? [+-]\d{4})\s+[A-Z]+\s+\([^)]+\):\s+(.*)$/,
  );

  if (!match) {
    return null;
  }

  const [, timestampPart, message] = match;

  if (!timestampPart || !message) {
    return null;
  }

  return {
    timestamp: parsePrettyTimestamp(timestampPart),
    message,
  };
}

function parsePrettyTimestamp(raw: string): number | null {
  const match = raw.match(/^([\d-]+) ([\d:.]+) ([+-]\d{2})(\d{2})$/);

  if (!match) {
    return null;
  }

  const [, date, time, offsetHours, offsetMinutes] = match;

  if (!date || !time || !offsetHours || !offsetMinutes) {
    return null;
  }

  const iso = `${date}T${time}${offsetHours}:${offsetMinutes}`;
  const parsed = Date.parse(iso);

  return Number.isNaN(parsed) ? null : parsed;
}

function extractVerificationLink(line: string): string | null {
  const doubleQuoted = line.match(/verificationLink[:=]\s*"([^"\s]+)"/);
  if (doubleQuoted?.[1]) {
    return doubleQuoted[1];
  }

  const singleQuoted = line.match(/verificationLink[:=]\s*'([^'\s]+)'/);
  if (singleQuoted?.[1]) {
    return singleQuoted[1];
  }

  const unquoted = line.match(/verificationLink[:=]\s*([^\s,]+)/);
  if (unquoted?.[1]) {
    return unquoted[1].replace(/[,;]+$/, '');
  }

  return null;
}
