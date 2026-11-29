import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command, mode }) => {
  const { VITE_API_URL } = loadEnv(mode, process.cwd(), '');
  if (command === 'build' && !VITE_API_URL) {
    throw new Error('Set VITE_API_URL to the deployed API base URL before building for production.');
  }

  return {
    plugins: [react()],
    server: {
      port: 3000,
      open: false,
      proxy: {
        '/api': {
          target: 'http://localhost:8000',
          changeOrigin: true
        }
      }
    }
  };
});
