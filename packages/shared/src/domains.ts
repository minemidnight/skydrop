/**
 * Centralized domain configuration for SkyDrop
 * Single source of truth for all local development domains
 */

export const SKYDROP_DOMAINS = [
  'app.local.skydrop.dev',
  'admin.local.skydrop.dev',
  'docs.local.skydrop.dev',
  'traefik.local.skydrop.dev',
  'grafana.local.skydrop.dev',
] as const;

export type SkyDropDomain = typeof SKYDROP_DOMAINS[number];

export const HOSTS_MARKER = '# SkyDrop Local Development';