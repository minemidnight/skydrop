import type { Config } from '@react-router/dev/config';

export default {
  // Enable SSR for SEO - Google needs HTML
  ssr: true,
  
  // Prerender static pages for top dropzones
  async prerender() {
    // TODO: Fetch top 100 dropzones and generate static pages
    // For now, just prerender the homepage
    return ['/'];
  },
} satisfies Config;
