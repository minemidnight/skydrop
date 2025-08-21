import { defineConfig } from 'vitepress'

// https://vitepress.dev/reference/site-config
export default defineConfig({
  title: 'SkyDrop',
  description: 'SkyDrop Developer and Architecture Documentation',

  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    nav: [
      { text: 'Home', link: '/' },
      { text: 'Architecture', link: '/architecture/overview' },
    ],

    sidebar: [
      {
        text: 'Introduction',
        items: [{ text: 'Getting Started', link: '/getting-started' }],
      },
      {
        text: 'Architecture',
        items: [
          { text: 'Overview', link: '/architecture/overview' },
          { text: 'Frontend', link: '/architecture/frontend' },
          { text: 'Backend', link: '/architecture/backend' },
          { text: 'Infrastructure', link: '/architecture/infrastructure' },
        ],
      },
      {
        text: 'Development',
        items: [
          { text: 'Local Setup', link: '/development/local-setup' },
          { text: 'Commands', link: '/development/commands' },
        ],
      },
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/minemidnight/skydrop' },
    ],
  },
})
