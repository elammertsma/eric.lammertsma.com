// @ts-check
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: 'https://eric.lammertsma.com',
  // Emit `about.html` instead of `about/index.html`; Firebase's `cleanUrls` serves it at `/about`.
  trailingSlash: 'never',
  build: { format: 'file' },
  // /resume only forwards to the latest resume PDF
  integrations: [react(), sitemap({ filter: (page) => !page.endsWith('/resume') })],
  vite: {
    plugins: [tailwindcss()],
  },
});
