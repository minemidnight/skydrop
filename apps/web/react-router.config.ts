import type { Config } from '@react-router/dev/config';

export default {
  ssr: false,
  // Disable prerendering to avoid SSR context errors in pure SPA mode
  async prerender() {
    return [];
  },
} satisfies Config;
