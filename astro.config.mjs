// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://bbfishes.github.io',
  base: '/starside-web',
  integrations: [sitemap()],
});
