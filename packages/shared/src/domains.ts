/**
 * Centralized domain configuration for SkyDrop
 * Single source of truth for all local development domains
 */

export const SKYDROP_DOMAINS = [
  'app.local.skydrop.zone',
  'admin.local.skydrop.zone',
  'docs.local.skydrop.zone',
  'traefik.local.skydrop.zone',
  'grafana.local.skydrop.zone',
  'dev.local.skydrop.zone',
] as const;

export type SkyDropDomain = typeof SKYDROP_DOMAINS[number];

export const HOSTS_MARKER = '# SkyDrop Local Development';