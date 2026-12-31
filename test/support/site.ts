// The built site in dist/, served the way wisp.place serves it. Run
// `bun run build` first.
import { shellFor } from '../../src/integrations/shell'

const DIST = new URL('../../dist/', import.meta.url).pathname

export function serveSite() {
	return Bun.serve({
		port: 0,
		hostname: '127.0.0.1',
		async fetch(request) {
			let path = shellFor(new URL(request.url).pathname) ?? new URL(request.url).pathname
			if (path.endsWith('/')) path += 'index.html'
			const file = Bun.file(DIST + decodeURIComponent(path))
			return (await file.exists()) ? new Response(file) : new Response(Bun.file(`${DIST}404.html`), { status: 404 })
		},
	})
}
