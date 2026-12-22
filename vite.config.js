import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import path from 'node:path'
import { createLocalApi } from './server/local-api.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'LOCAL_')
  const localApi = createLocalApi({
    databasePath: path.resolve(process.cwd(), 'data', 'va-rise-local.sqlite'),
    uploadDirectory: path.resolve(process.cwd(), 'public', 'images', 'courses'),
    adminUser: env.LOCAL_ADMIN_USERNAME || 'admin',
    adminPassword: env.LOCAL_ADMIN_PASSWORD || 'admin',
  })
  const apiPlugin = {
    name: 'va-rise-local-api',
    configureServer(server) {
      server.middlewares.use('/api', localApi)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api', localApi)
    },
  }
  return { plugins: [react(), apiPlugin], server: { host: '127.0.0.1' } }
})
