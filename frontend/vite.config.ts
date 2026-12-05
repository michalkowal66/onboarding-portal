import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:5080', changeOrigin: false },
    },
  },
  build: {
    // Zbudowany frontend serwuje backend ASP.NET z wwwroot.
    outDir: '../backend/src/Onboarding.Api/wwwroot',
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        // Biblioteki w osobnych paczkach – zmieniają się rzadziej niż kod aplikacji, więc przeglądarka trzyma je w cache.
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
            { name: 'vendor-ui', test: /node_modules[\\/](@base-ui|@floating-ui|sonner|lucide-react|cn|tabbable)[\\/]/ },
            { name: 'vendor-markdown', test: /node_modules[\\/](react-markdown|remark-[^\\/]+|rehype-[^\\/]+|mdast-[^\\/]+|hast-[^\\/]+|micromark[^\\/]*|unified|unist-[^\\/]+|vfile[^\\/]*|devlop|property-information|space-separated-tokens|comma-separated-tokens|decode-named-character-reference|character-entities[^\\/]*|ccount|markdown-table|longest-streak|zwitch|trim-lines|bail|is-plain-obj|trough|html-url-attributes|estree-util-is-identifier-name|style-to-[^\\/]+|inline-style-parser|extend)[\\/]/ },
            { name: 'vendor-data', test: /node_modules[\\/](zod|react-hook-form|@hookform|@tanstack)[\\/]/ },
          ],
        },
      },
    },
  },
})
