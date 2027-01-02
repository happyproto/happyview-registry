import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { favicon } from './favicon'

const ds = (path: string) => readFileSync(createRequire(join(process.cwd(), 'package.json')).resolve(`@happyview/design-system/${path}`))
const body = async (res: Response) => Buffer.from(await res.arrayBuffer())

describe('favicon', () => {
	test("is HappyProto's, not HappyView's", async () => {
		const ico = await body(favicon('favicon.ico', 'image/x-icon'))
		expect(ico.equals(ds('favicon.ico'))).toBe(true)
		expect(ico.equals(ds('happyview/favicon.ico'))).toBe(false)
		const png = await body(favicon('favicon.png', 'image/png'))
		expect(png.subarray(1, 4).toString()).toBe('PNG')
		expect(png.readUInt32BE(16)).toBe(48)
		expect(ico.includes(png)).toBe(true)
	})
})
