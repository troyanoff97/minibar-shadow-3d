import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function normalizeBase(value: string | undefined): string {
  const path = (value ?? '/').trim();
  const segments = path.split('/').filter(Boolean);

  if (segments.some((part) => part === '.' || part === '..' || !/^[A-Za-z0-9._~-]+$/.test(part))) {
    throw new Error('VITE_BASE_PATH must be a pathname such as / or /minibar-shadow-3d/.');
  }

  return segments.length ? `/${segments.join('/')}/` : '/';
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    base: normalizeBase(env.VITE_BASE_PATH),
    build: {
      target: 'es2022',
      outDir: 'dist',
      emptyOutDir: true,
    },
  };
});
