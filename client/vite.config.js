import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-flow': ['@xyflow/react'],
          'vendor-elk': ['elkjs/lib/elk.bundled.js'],
          'vendor-motion': ['framer-motion'],
          'vendor-three': ['three'],
        },
      },
    },
  },
  server: {
    port: 3000,
    open: false,
  },
});
