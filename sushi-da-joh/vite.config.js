import { defineConfig, loadEnv } from 'vite';
import { resolve } from 'node:path';

// URL pública do site (para as tags de compartilhamento). Na Vercel é preenchida sozinha.
process.env.VITE_SITE_URL ||= process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'https://sushidajoh.vercel.app';

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env };
  const demo = !(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY) || env.VITE_TEST_MODE === '1';
  return {
    plugins: [{
      // Em modo teste (sem Supabase ou VITE_TEST_MODE=1) pede para o Google não indexar.
      name: 'demo-noindex',
      transformIndexHtml: (html) => (demo && !html.includes('name="robots"')
        ? html.replace('</head>', '  <meta name="robots" content="noindex" />\n</head>')
        : html),
    }],
    build: {
      target: 'es2020',
      rollupOptions: {
        input: {
          main: resolve(import.meta.dirname, 'index.html'),
          admin: resolve(import.meta.dirname, 'admin.html'),
        },
      },
    },
  };
});
