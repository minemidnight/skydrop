import { describe, expect, it } from 'vitest';

import { HOSTS_MARKER } from './domains.js';
import { stripSkyDropHostsEntries } from './hosts.js';

const BLOCK = `${HOSTS_MARKER}\n127.0.0.1 app.local.skydrop.zone\n${HOSTS_MARKER} End`;

describe('stripSkyDropHostsEntries', () => {
  it('removes the SkyDrop block from unix style hosts files', () => {
    const original = `127.0.0.1 localhost\n${BLOCK}\n`;

    const cleaned = stripSkyDropHostsEntries(original);

    expect(cleaned).toBe('127.0.0.1 localhost\n');
  });

  it('removes the SkyDrop block from windows style hosts files', () => {
    const original = `127.0.0.1 localhost\r\n${BLOCK.replace(/\n/g, '\r\n')}\r\n`;

    const cleaned = stripSkyDropHostsEntries(original);

    expect(cleaned).toBe('127.0.0.1 localhost\r\n');
  });

  it('returns the original content when no block exists', () => {
    const original = '127.0.0.1 localhost\n';

    const cleaned = stripSkyDropHostsEntries(original);

    expect(cleaned).toBe(original);
  });
});
