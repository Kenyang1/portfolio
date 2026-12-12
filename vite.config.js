import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  build: { assetsDir: '_vite' },
  publicDir: isSsrBuild ? false : '.static',
}));
