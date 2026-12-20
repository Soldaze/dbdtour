import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://balancedbydaylight.com https://shizu.reineemedia.workers.dev",
  "connect-src 'self' https://shizu.reineemedia.workers.dev https://balancedbydaylight.com",
  "worker-src 'self' blob:",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ')

const cspMetaPlugin = {
  name: 'inject-csp-meta',
  apply: 'build',
  transformIndexHtml() {
    return [
      {
        tag: 'meta',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content: CSP_POLICY,
        },
        injectTo: 'head-prepend',
      },
    ]
  },
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), cspMetaPlugin],
})
