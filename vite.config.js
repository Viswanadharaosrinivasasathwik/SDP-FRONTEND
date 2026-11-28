import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/postcss';

export default defineConfig({
  plugins: [react()],
  css: {
    postcss: {
      plugins: [tailwindcss()],
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/auth': {
        target: 'http://localhost:2029',
        changeOrigin: true,
      },
      '/profile': {
        target: 'http://localhost:2029',
        changeOrigin: true,
      },
      '/job': {
        target: 'http://localhost:2029',
        changeOrigin: true,
      },
      '/application': {
        target: 'http://localhost:2029',
        changeOrigin: true,
      },
    },
  },
});
