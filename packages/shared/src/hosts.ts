import { HOSTS_MARKER } from './domains.js';

const CRLF = '\r\n';
const LF = '\n';

function usesWindowsNewlines(content: string): boolean {
  return content.includes(CRLF);
}

function restoreNewlines(original: string, normalized: string): string {
  if (usesWindowsNewlines(original)) {
    return normalized.replace(/\n/g, CRLF);
  }

  return normalized;
}

function normalizeNewlines(content: string): string {
  return content.replace(/\r\n/g, LF);
}

/**
 * Removes the SkyDrop hosts block from the provided hosts file contents.
 * Preserves the original newline style (LF vs CRLF).
 */
export function stripSkyDropHostsEntries(hostsContent: string): string {
  const normalized = normalizeNewlines(hostsContent);
  const lines = normalized.split(LF);

  const filtered: string[] = [];
  let inSkyDropSection = false;

  for (const line of lines) {
    const isMarkerLine = line.includes(HOSTS_MARKER);

    if (!inSkyDropSection && isMarkerLine && !line.includes('End')) {
      inSkyDropSection = true;
      continue;
    }

    if (inSkyDropSection && isMarkerLine && line.includes('End')) {
      inSkyDropSection = false;
      continue;
    }

    if (!inSkyDropSection) {
      filtered.push(line);
    }
  }

  const cleanedNormalized = filtered.join(LF);

  // If nothing changed, return the original string untouched.
  if (cleanedNormalized === normalized) {
    return hostsContent;
  }

  const cleaned = restoreNewlines(hostsContent, cleanedNormalized);

  return cleaned;
}
