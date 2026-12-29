import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The browser tests use other ports, so they can run next to the development servers.
const api = process.env.API_URL ?? 'http://localhost:4000';

const server = {
  port: Number(process.env.WEB_PORT ?? 5173),
  strictPort: true,
  // The browser sees one address, as it does in the final build, so cookies work the same way.
  proxy: { '/api': api, '/uploads': api, '/socket.io': { target: api, ws: true } },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server,
  preview: server,
});
