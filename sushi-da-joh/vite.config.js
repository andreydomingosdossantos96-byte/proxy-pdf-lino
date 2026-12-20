import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// URL pública do site (para as tags de compartilhamento). Na Vercel é preenchida sozinha.
process.env.VITE_SITE_URL ||= process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'https://sushidajoh.vercel.app';

export default defineConfig({
  build: {
    target: 'es2020',
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        admin: resolve(import.meta.dirname, 'admin.html'),
      },
    },
  },
});
