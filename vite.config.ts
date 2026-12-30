import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { Plugin } from 'vite';

/**
 * Dev-only proxy so testing live Moodle .ics URLs in the desktop browser
 * doesn't hit CORS. On the Android APK, CapacitorHttp fetches directly.
 */
function moodleDevProxy(): Plugin {
  return {
    name: 'moodle-ics-dev-proxy',
    configureServer(server) {
      server.middlewares.use('/api/moodle-ics', async (req, res) => {
        try {
          const parsed = new URL(req.url || '', 'http://localhost');
          const target = parsed.searchParams.get('url');
          if (!target || !/^https?:\/\//i.test(target)) {
            res.statusCode = 400;
            res.end('Missing or invalid url parameter');
            return;
          }

          const upstream = await fetch(target, {
            headers: { Accept: 'text/calendar, text/plain, */*' },
          });
          const body = await upstream.text();
          res.statusCode = upstream.status;
          res.setHeader('Content-Type', upstream.headers.get('content-type') || 'text/calendar; charset=utf-8');
          res.end(body);
        } catch (err) {
          res.statusCode = 502;
          res.end(err instanceof Error ? err.message : 'Proxy fetch failed');
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), moodleDevProxy()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
