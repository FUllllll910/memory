import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'


function figmaAssetResolver() {
  return {
    name: 'figma-asset-resolver',
    resolveId(id) {
      if (id.startsWith('figma:asset/')) {
        const filename = id.replace('figma:asset/', '')
        return path.resolve(__dirname, 'src/assets', filename)
      }
    },
  }
}

function frontendSecretGuard() {
  return {
    name: 'frontend-secret-guard',
    configResolved() {
      const forbidden = Object.keys(process.env).filter((key) => /APP_SECRET|APPSECRET|WECHAT_SECRET|WECHAT_APP_SECRET/i.test(key))
      if (forbidden.length > 0) {
        throw new Error(`Do not expose backend secrets to the frontend build: ${forbidden.join(', ')}`)
      }
    },
  }
}

export default defineConfig({
  plugins: [
    frontendSecretGuard(),
    figmaAssetResolver(),
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
})
