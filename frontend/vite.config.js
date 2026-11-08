import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// En-têtes de sécurité appliqués aussi en développement et en aperçu.
// La politique CSP complète (stricte) est fournie pour la production dans deploy/nginx-security.conf.
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
}

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: '127.0.0.1', // jamais exposé sur le réseau local par défaut
    headers: securityHeaders,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/storage': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  preview: { headers: securityHeaders },
  // En production : aucun console.log/error dans le navigateur et aucune source map publique
  esbuild: { drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [] },
  build: { sourcemap: false },
})
