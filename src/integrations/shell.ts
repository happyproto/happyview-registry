// Every plugin page is the same static shell, /plugins/view/, which reads the
// plugin from the address and fetches it, and every template page is
// /templates/view/. On wisp.place a 200 rewrite in dist/_redirects
// (https://docs.wisp.place/redirects/) serves them for every
// /plugins/<actor>/<name>/ and /templates/<actor>/<name>/ path; the dev server
// does the same.
import { writeFile } from 'node:fs/promises'
import type { AstroIntegration } from 'astro'

export const SHELLS = ['plugins', 'templates'] as const

export const redirectLines = () => [...SHELLS.map((s) => `/${s}/* /${s}/view/index.html 200`), '/* /404.html 404']

/** The shell's path for a plugin or template page, or undefined for any other path. */
export function shellFor(path: string): string | undefined {
	const [pathname = ''] = path.split('?', 1)
	const match = /^\/(plugins|templates)\/([^/]+)\/[^/]+\/?$/.exec(pathname)
	if (!match || match[2] === 'view') return undefined
	return `/${match[1]}/view/`
}

export function pluginShell(): AstroIntegration {
	return {
		name: 'registry-plugin-shell',
		hooks: {
			'astro:server:setup': ({ server }) => {
				server.middlewares.use((req, _res, next) => {
					const shell = req.url ? shellFor(req.url) : undefined
					if (shell) req.url = shell
					next()
				})
			},
			'astro:build:done': async ({ dir }) => {
				await writeFile(new URL('_redirects', dir), redirectLines().join('\n') + '\n')
			},
		},
	}
}
