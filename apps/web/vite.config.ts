import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const api = 'http://localhost:4000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    // The browser sees one address, as it does in the final build, so cookies work the same way.
    proxy: { '/api': api, '/uploads': api, '/socket.io': { target: api, ws: true } },
  },
});
