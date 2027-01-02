import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const site = createRequire(join(process.cwd(), 'package.json'))

/** The largest image in an .ico whose images are PNGs. */
export function largestPng(ico: Buffer): Buffer {
	const images = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => {
		const entry = 6 + 16 * i
		return { width: ico[entry] || 256, size: ico.readUInt32LE(entry + 8), offset: ico.readUInt32LE(entry + 12) }
	})
	const { size, offset } = images.reduce((a, b) => (b.width > a.width ? b : a))
	return ico.subarray(offset, offset + size)
}

export function favicon(name: 'favicon.ico' | 'favicon.png', type: string): Response {
	const ico = readFileSync(site.resolve('@happyview/design-system/favicon.ico'))
	return new Response(new Uint8Array(name === 'favicon.ico' ? ico : largestPng(ico)), { headers: { 'Content-Type': type } })
}
