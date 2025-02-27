import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './', // Ensures correct asset paths
  build: {
    outDir: 'dist', // Vite outputs to `dist`
  },
  server: {
    historyApiFallback: true, // Fixes 404 on reload
  },
});
