import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const repo = path.resolve(import.meta.dirname, '..');
const DEMO = ['demomap', 'demosop', 'demologo'];
const TYPES: Record<string, string> = { '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };

// The demo folders live at the repo root. Serve them in dev and copy them into dist/ for a static build.
// When the Python server runs the app (phase 2), it serves these folders itself.
function demoFolders(): Plugin {
  return {
    name: 'demo-folders',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url || '').split('?')[0]);
        const m = url.match(/^\/(demomap|demosop|demologo)\/([^/]+)$/);
        if (!m) return next();
        const file = path.join(repo, m[1], m[2]);
        if (!fs.existsSync(file)) { res.statusCode = 404; res.end(); return; }
        res.setHeader('Content-Type', TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
        res.end(fs.readFileSync(file));
      });
    },
    closeBundle() {
      for (const d of DEMO) fs.cpSync(path.join(repo, d), path.join(import.meta.dirname, 'dist', d), { recursive: true });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), demoFolders()],
  server: {
    fs: { allow: [repo] },
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
