// Every plugin page is the same static shell, /plugins/view/, which reads the
// plugin from the address and fetches it. On wisp.place a 200 rewrite in
// dist/_redirects (https://docs.wisp.place/redirects/) serves it for every
// /plugins/<actor>/<name>/ path; the dev server does the same.
import { writeFile } from 'node:fs/promises'
import type { AstroIntegration } from 'astro'

export const SHELL = '/plugins/view/'

export const redirectLines = () => ['/plugins/* /plugins/view/index.html 200', '/* /404.html 404']

/** The shell's path for a plugin page, or undefined for any other path. */
export function shellFor(path: string): string | undefined {
	const [pathname = ''] = path.split('?', 1)
	if (pathname.startsWith(SHELL)) return undefined
	return /^\/plugins\/[^/]+\/[^/]+\/?$/.test(pathname) ? SHELL : undefined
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
