import { defineConfig } from 'vitepress';

// https://vitepress.dev/reference/site-config
export default defineConfig({
  title: 'SkyDrop',
  description: 'Developer Documentation for the SkyDrop Project',
  base: '/',
  cleanUrls: true,
  lastUpdated: true,

  // Pagefind integration for full-text search
  vite: {
    plugins: [],
  },
  buildEnd: async ({ outDir }) => {
    const { execa } = await import('execa');
    await execa('npx', ['pagefind', '--site', outDir], {
      stdio: 'inherit',
    });
  },

  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    logo: '/logo.svg', // You'll need to add a logo file
    siteTitle: 'SkyDrop Docs',

    nav: [
      { text: 'Home', link: '/' },
      { text: 'Architecture', link: '/architecture/overview' },
      { text: 'Development', link: '/development/setup' },
      { text: 'Deployment', link: '/deployment/local' },
    ],

    sidebar: {
      '/architecture/': [
        {
          text: 'Architecture',
          items: [
            { text: 'Overview', link: '/architecture/overview' },
            { text: 'Infrastructure', link: '/architecture/infrastructure' },
            { text: 'Frontend', link: '/architecture/frontend' },
            { text: 'Backend', link: '/architecture/backend' },
          ],
        },
      ],
      '/development/': [
        {
          text: 'Development Guide',
          items: [
            { text: 'Local Setup', link: '/development/setup' },
            { text: 'Commands', link: '/development/commands' },
            { text: 'Testing', link: '/development/testing' },
            { text: 'Secrets Management', link: '/development/secrets' },
          ],
        },
      ],
      '/deployment/': [
        {
          text: 'Deployment',
          items: [
            { text: 'Local (k3d)', link: '/deployment/local' },
            { text: 'Production', link: '/deployment/production' },
            { text: 'Troubleshooting', link: '/deployment/troubleshooting' },
          ],
        },
      ],
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/your-org/skydrop' },
    ],

    search: {
      provider: 'local',
      options: {
        // Pagefind options if needed
      },
    },

    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © 2025-present SkyDrop',
    },
  },
});