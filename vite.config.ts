import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: { main: 'index.html', productionPreview: 'scripts/production-preview.html', bindingPreview: 'scripts/binding-preview.html' },
    },
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
    // This workspace can be edited through a mounted filesystem whose native
    // change notifications are missed. Keep development transforms current.
    watch: { usePolling: true, interval: 500 },
  },
});


