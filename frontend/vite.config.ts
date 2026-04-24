import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/agents': 'http://localhost:3001',
      '/tasks': 'http://localhost:3001',
      '/approvals': 'http://localhost:3001',
      '/messages': 'http://localhost:3001',
      '/events': 'http://localhost:3001',
      '/stats': 'http://localhost:3001',
      '/logs': 'http://localhost:3001',
      '/health': 'http://localhost:3001',
    },
  },
});
