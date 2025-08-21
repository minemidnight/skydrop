import uiPreset from '@skydrop/ui/tailwind.config';
import type { Config } from 'tailwindcss';

const config: Config = {
  presets: [uiPreset],
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    '../../packages/ui/src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
};

export default config;
