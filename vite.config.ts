import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages 部署到 https://yizhiyu-bot.github.io/-/ 子路径，本地开发保持 '/'
const base = process.env.GITHUB_ACTIONS ? '/-/' : '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg', 'audio/*.mp3', 'audio/audio-manifest.json'],
      manifest: {
        name: '拼音精灵岛',
        short_name: '拼音精灵岛',
        description: '小学二年级趣味拼音闯关与精灵养成',
        start_url: base,
        scope: base,
        theme_color: '#fffbeb',
        background_color: '#fffbeb',
        display: 'standalone',
        orientation: 'any',
        icons: [
          {
            src: `${base}icons/icon.svg`,
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        // 124 个离线 MP3 总计仅 ~1.3MB，全部纳入预缓存，首次打开后断网也能完整发声
        globPatterns: ['**/*.{js,css,html,svg,woff2,json,mp3}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: `${base}index.html`,
        runtimeCaching: [
          {
            urlPattern: /\/audio\/.*\.mp3$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'pinyin-audio-cache',
              expiration: {
                maxEntries: 2000,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
        ],
      },
    }),
  ],
});
