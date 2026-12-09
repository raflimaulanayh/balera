import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { handleAuctionChat } from './api/auction-chat.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    {
      name: 'balera-auction-chat',
      configureServer(server) {
        const env = loadEnv(mode, process.cwd(), 'GEMINI_')
        server.middlewares.use('/api/auction-chat', (req, res) => {
          void handleAuctionChat(req, res, env)
        })
      },
    },
  ],
}))
