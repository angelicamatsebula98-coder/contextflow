import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function trailingSlashRedirect() {
  return {
    name: 'contextflow-trailing-slash',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const [path, query] = String(req.url || '').split('?');
        if (path === '/ContextFlow') {
          res.statusCode = 302;
          res.setHeader('Location', `/ContextFlow/${query ? `?${query}` : ''}`);
          res.end();
          return;
        }
        next();
      });
    }
  };
}

export default defineConfig(({ command }) => ({
  root: 'src/frontend',
  // Local preview lives under /ContextFlow/; the Forge build must stay relative
  // so Atlassian can serve the bundled assets from its own resource URL.
  base: command === 'serve' ? '/ContextFlow/' : './',
  plugins: [react(), trailingSlashRedirect()],
  build: {
    outDir: '../../static/contextflow/build',
    emptyOutDir: true,
    sourcemap: false,
    target: 'es2022'
  },
  server: {
    port: 5175,
    strictPort: true
  }
}));
