import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const rootDir = import.meta.dirname;

export default defineConfig({
  root: resolve(rootDir, 'admin'),
  envDir: rootDir,
  publicDir: resolve(rootDir, 'admin/public'),
  plugins: [react()],
  server: {
    port: 5174,
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
  build: {
    outDir: resolve(rootDir, 'dist-admin'),
    emptyOutDir: true,
  },
});
