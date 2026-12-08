/// <reference types="vitest/config" />
import { copyFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * GitHub Pages serves 404.html for any path it cannot find and performs no SPA
 * rewrite, so a deep link such as /flags would otherwise fail. Shipping the app
 * as 404.html too makes the router pick the route up from the URL.
 */
function githubPagesSpaFallback(): Plugin {
  let outDir = 'dist'

  return {
    name: 'github-pages-spa-fallback',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    closeBundle() {
      copyFileSync(`${outDir}/index.html`, `${outDir}/404.html`)
    },
  }
}

export default defineConfig({
  // A project page lives under /<repo>/, so CI passes VITE_BASE.
  // Local dev and local builds stay at the root.
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), githubPagesSpaFallback()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        // The styles directory is on the load path, so any .scss file
        // can simply write `@use 'core'`.
        loadPaths: [fileURLToPath(new URL('./src/styles', import.meta.url))],
        // Variables, mixins and functions available in every .scss file.
        additionalData: "@use 'core' as *;\n",
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // Components are tested by role and text, never by class name, so the
    // stylesheets are not compiled.
    css: false,
    restoreMocks: true,
  },
})
