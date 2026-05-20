import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: { '@': path.resolve(__dirname, '.') },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      // In local dev, proxy /api/espn to a simple fetch handler
      // so we don't hit CORS from localhost either
      proxy: {
        '/api/espn': {
          target: 'https://site.api.espn.com',
          changeOrigin: true,
          rewrite: (path) => {
            // Parse our query params and rewrite to ESPN's real URL
            const url = new URL('http://localhost' + path);
            const sport  = url.searchParams.get('sport')  ?? 'basketball';
            const league = url.searchParams.get('league') ?? 'nba';
            const type   = url.searchParams.get('type')   ?? 'scoreboard';
            const today  = new Date();
            const dateStr = `${today.getFullYear()}${String(today.getMonth()+1).padStart(2,'0')}${String(today.getDate()).padStart(2,'0')}`;
            if (type === 'scoreboard') {
              return `/apis/site/v2/sports/${sport}/${league}/scoreboard?dates=${dateStr}&limit=25`;
            }
            return `/apis/site/v2/sports/${sport}/${league}/injuries?limit=200`;
          },
        },
      },
    },
  };
});


