import type { SyncpackConfig } from 'syncpack';

const config: SyncpackConfig = {
  semverGroups: [
    {
      packages: ['**'],
      dependencies: [
        'react',
        'react-dom',
        '@types/react',
        '@types/react-dom',
        'vite',
        '@remix-run/dev',
        '@remix-run/node',
        '@remix-run/react',
        '@remix-run/serve',
        'hono',
      ],
    },
  ],
  versionGroups: [
    {
      dependencies: ['react', 'react-dom'],
      policy: 'greatest',
    },
    {
      dependencies: [
        '@remix-run/dev',
        '@remix-run/node',
        '@remix-run/react',
        '@remix-run/serve',
      ],
      policy: 'greatest',
    },
    {
      dependencies: ['vite'],
      policy: 'greatest',
    },
    {
      dependencies: ['hono'],
      policy: 'greatest',
    },
    {
      dependencies: ['@types/react', '@types/react-dom'],
      policy: 'wildcard',
    },
  ],
  sortAz: ['**/package.json'],
  sortFirst: ['name', 'private', 'workspace', 'version'],
};

export default config;
