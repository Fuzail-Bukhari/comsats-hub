import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true, // Ensures dist is cleaned before each build
    rollupOptions: {
      output: {
        manualChunks: undefined, // Avoid unnecessary chunk splitting for small apps
      },
    },
  },
  server: {
    historyApiFallback: true, // Ensures SPA routing works locally
    open: true, // Auto-open browser for dev
  },
  resolve: {
    alias: {
      '@': '/src', // Optional: for cleaner imports if needed
    },
  },
});