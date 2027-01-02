// The home page and the docs in a real browser, against the built site in
// dist/. Run `bun run build` first.
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { chromium, type Browser, type Page } from 'playwright-core'
import { DOCS_NAV } from '../src/docs-nav'
import { serveSite } from './support/site'

let server: ReturnType<typeof serveSite>
let browser: Browser

beforeAll(async () => {
	server = serveSite()
	browser = await chromium.launch()
})

afterAll(async () => {
	await browser?.close()
	server?.stop(true)
})

async function open(path: string): Promise<Page> {
	const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
	await context.route('https://api.happyproto.at/xrpc/**', (route) => route.fulfill({ json: { projects: [] }, headers: { 'access-control-allow-origin': '*' } }))
	const page = await context.newPage()
	await page.goto(`${server.url.origin}${path}`)
	return page
}

describe('home', () => {
	test('links to the plugin and template lists', async () => {
		const page = await open('/')
		expect(await page.locator('.home-feature-foot a').evaluateAll((links) => links.map((a) => a.getAttribute('href')))).toEqual(['/plugins/', '/templates/'])
		expect(await page.locator('.hv-top-bar-section-nav [aria-current=page]').textContent()).toBe('Overview')
		await page.context().close()
	})

	test('sends an old plugin search to the plugin list', async () => {
		const page = await open('/?q=lua&type=interpreter')
		await page.waitForURL((url) => url.pathname === '/plugins/')
		expect(new URL(page.url()).search).toBe('?q=lua&type=interpreter')
		await page.context().close()
	})
})

describe('docs', () => {
	test('every page in the nav is built and marks itself current', async () => {
		const page = await open('/docs/')
		for (const item of DOCS_NAV.flatMap((group) => group.items)) {
			const response = await page.goto(`${server.url.origin}${item.path}`)
			expect(response?.status()).toBe(200)
			expect(await page.locator('.docs-nav [aria-current=page]').textContent()).toBe(item.label)
		}
		await page.context().close()
	})
})
