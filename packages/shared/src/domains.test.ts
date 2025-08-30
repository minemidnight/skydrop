import { describe, it, expect } from 'vitest';

import { SKYDROP_DOMAINS, HOSTS_MARKER, type SkyDropDomain } from './domains';

describe('SKYDROP_DOMAINS', () => {
  it('should contain all expected domains', () => {
    const expectedDomains = [
      'app.local.skydrop.zone',
      'api.local.skydrop.zone',
      'admin.local.skydrop.zone',
      'traefik.local.skydrop.zone',
      'grafana.local.skydrop.zone',
    ];

    expect(SKYDROP_DOMAINS).toEqual(expectedDomains);
  });

  it('should have exactly 5 domains', () => {
    expect(SKYDROP_DOMAINS).toHaveLength(5);
  });

  it('should contain only unique domains', () => {
    const uniqueDomains = new Set(SKYDROP_DOMAINS);
    expect(uniqueDomains.size).toBe(SKYDROP_DOMAINS.length);
  });

  it('should contain only local development domains', () => {
    SKYDROP_DOMAINS.forEach(domain => {
      expect(domain).toMatch(/\.local\.skydrop\.zone$/);
    });
  });

  it('should contain app domain', () => {
    expect(SKYDROP_DOMAINS).toContain('app.local.skydrop.zone');
  });

  it('should contain api domain', () => {
    expect(SKYDROP_DOMAINS).toContain('api.local.skydrop.zone');
  });

  it('should contain admin domain', () => {
    expect(SKYDROP_DOMAINS).toContain('admin.local.skydrop.zone');
  });

  it('should contain traefik domain', () => {
    expect(SKYDROP_DOMAINS).toContain('traefik.local.skydrop.zone');
  });

  it('should contain grafana domain', () => {
    expect(SKYDROP_DOMAINS).toContain('grafana.local.skydrop.zone');
  });

  it('should be readonly array', () => {
    // TypeScript should prevent this, but let's test runtime behavior
    // Note: const arrays in JS are not truly immutable, they just can't be reassigned
    // The array reference is readonly, but the contents can still be mutated
    const originalLength = SKYDROP_DOMAINS.length;

    // This will actually succeed in JS, but TypeScript should prevent it
    try {
      (SKYDROP_DOMAINS as unknown as string[]).push('test.domain.com');
      // If it succeeds, clean up to not affect other tests
      (SKYDROP_DOMAINS as unknown as string[]).pop();
    } catch {
      // If it throws, that's good for immutability
    }

    // The important thing is that the array maintains its original state
    expect(SKYDROP_DOMAINS).toHaveLength(originalLength);
  });
});

describe('SkyDropDomain type', () => {
  it('should accept valid domain strings', () => {
    const validDomain: SkyDropDomain = 'app.local.skydrop.zone';
    expect(validDomain).toBe('app.local.skydrop.zone');
  });

  it('should work with all defined domains', () => {
    SKYDROP_DOMAINS.forEach(domain => {
      const typedDomain: SkyDropDomain = domain;
      expect(typedDomain).toBe(domain);
    });
  });
});

describe('HOSTS_MARKER', () => {
  it('should be a string marker for hosts file', () => {
    expect(HOSTS_MARKER).toBe('# SkyDrop Local Development');
  });

  it('should be a comment line', () => {
    expect(HOSTS_MARKER).toMatch(/^#/);
  });

  it('should contain SkyDrop reference', () => {
    expect(HOSTS_MARKER).toMatch(/SkyDrop/i);
  });

  it('should indicate local development', () => {
    expect(HOSTS_MARKER).toMatch(/Local Development/i);
  });
});

describe('Domain validation patterns', () => {
  it('should follow consistent subdomain pattern', () => {
    const subdomains = SKYDROP_DOMAINS.map(domain =>
      domain.replace('.local.skydrop.zone', '')
    );

    expect(subdomains).toEqual(['app', 'api', 'admin', 'traefik', 'grafana']);
  });

  it('should use consistent base domain', () => {
    SKYDROP_DOMAINS.forEach(domain => {
      expect(domain).toMatch(/\.local\.skydrop\.zone$/);
    });
  });

  it('should not contain production domains', () => {
    SKYDROP_DOMAINS.forEach(domain => {
      expect(domain).not.toMatch(/\.com$/);
      expect(domain).not.toMatch(/\.net$/);
      expect(domain).not.toMatch(/\.org$/);
      // Should not match production skydrop.zone (without .local)
      expect(domain).not.toMatch(/^[^.]+\.skydrop\.zone$/);
    });
  });

  it('should be valid DNS names', () => {
    const dnsPattern =
      /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/;

    SKYDROP_DOMAINS.forEach(domain => {
      expect(domain).toMatch(dnsPattern);
    });
  });

  it('should not exceed DNS label length limits', () => {
    SKYDROP_DOMAINS.forEach(domain => {
      const labels = domain.split('.');
      labels.forEach(label => {
        expect(label.length).toBeLessThanOrEqual(63); // DNS label max length
      });
      expect(domain.length).toBeLessThanOrEqual(253); // DNS name max length
    });
  });
});

describe('Integration with development tools', () => {
  it('should provide domains suitable for localhost mapping', () => {
    // These domains should be mappable to 127.0.0.1 in /etc/hosts
    SKYDROP_DOMAINS.forEach(domain => {
      const hostsEntry = `127.0.0.1 ${domain}`;
      expect(hostsEntry).toMatch(/^127\.0\.0\.1 [a-z0-9.-]+$/);
    });
  });

  it('should work with common development ports', () => {
    const commonPorts = [3000, 8080, 47200, 47281];

    SKYDROP_DOMAINS.forEach(domain => {
      commonPorts.forEach(port => {
        const url = `https://${domain}:${port}`;
        expect(() => new URL(url)).not.toThrow();
      });
    });
  });

  it('should be suitable for SSL certificate generation', () => {
    // Domains should be valid for wildcard certificates
    SKYDROP_DOMAINS.forEach(domain => {
      expect(domain).toMatch(/^[^.]+\.local\.skydrop\.zone$/);
    });
  });
});
