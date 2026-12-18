import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// El puerto se fija a 5173 porque es el origen que la API tiene en CORS_ORIGIN.
// strictPort evita que Vite salte a 5174 (y rompa CORS) si el puerto está ocupado.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
  },
});
