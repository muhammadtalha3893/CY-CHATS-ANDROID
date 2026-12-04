import { defineConfig } from 'vite';

const LIVE_BACKEND = 'https://cy-chats-xxax.arcada.app';

export default defineConfig({
  envPrefix: ['VITE_'],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/api': {
        target: LIVE_BACKEND,
        changeOrigin: true,
        secure: true,
        headers: {
          Origin: LIVE_BACKEND,
        },
        cookieDomainRewrite: '',
      },
    },
  },
});
