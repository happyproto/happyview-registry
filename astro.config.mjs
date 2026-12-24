import { defineConfig } from 'astro/config'
import { pluginShell } from './src/integrations/shell.ts'

export default defineConfig({
  site: 'https://registry.happyview.dev',
  trailingSlash: 'ignore',
  integrations: [pluginShell()],
  server: { port: 5861, host: '127.0.0.1' },
  devToolbar: { enabled: false },
})
