import { defineConfig } from 'astro/config'
import { pluginShell } from './src/integrations/shell.ts'

export default defineConfig({
  site: 'https://registry.happyproto.at',
  trailingSlash: 'ignore',
  integrations: [pluginShell()],
  markdown: { shikiConfig: { themes: { light: 'light-plus', dark: 'dark-plus' }, defaultColor: false } },
  server: { port: 5861, host: '127.0.0.1' },
  devToolbar: { enabled: false },
})
