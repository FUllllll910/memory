import { defineConfig, loadEnv } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import organizeMemory from './api/organize-memory.js'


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

// Use the same API handler in development and in Vercel previews.
function localAiApi() {
  return {
    name: 'local-ai-api',
    configResolved(config) {
      const env = loadEnv(config.mode, process.cwd(), 'AI_');
      for (const key of ['AI_API_KEY', 'AI_BASE_URL', 'AI_MODEL', 'AI_INPUT_MODE']) {
        if (!process.env[key] && env[key]) process.env[key] = env[key];
      }
    },
    configureServer(server) {
      server.middlewares.use('/api/organize-memory', async (request, response) => {
        const reply = {
          setHeader: (name, value) => response.setHeader(name, value),
          status(code) { response.statusCode = code; return this; },
          json(value) { response.setHeader('Content-Type', 'application/json'); response.end(JSON.stringify(value)); },
        };
        let length = 0;
        const chunks = [];
        try {
          for await (const chunk of request) {
            length += chunk.length;
            if (length > 4_000_000) { reply.status(413).json({ error: '图片过大，请压缩后重试。' }); return; }
            chunks.push(chunk);
          }
          const raw = Buffer.concat(chunks).toString();
          request.body = raw ? JSON.parse(raw) : {};
          await organizeMemory(request, reply);
        } catch {
          if (!response.writableEnded) reply.status(400).json({ error: '请求格式无效。' });
        }
      });
    },
  };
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
    localAiApi(),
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
