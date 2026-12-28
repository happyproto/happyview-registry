// The install dialog in a real browser, against the built site in dist/ and a
// stand-in registry. Run `bun run build` first.
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright-core'
import { shellFor } from '../src/integrations/shell'

const DIST = new URL('../dist/', import.meta.url).pathname
const DID = 'did:plc:registrytest0000000000000'
const PLUGIN = `/plugins/example.test/example-plugin/`

const project = {
	did: DID,
	name: 'example-plugin',
	handle: 'example.test',
	pluginType: 'library',
	publication: { name: 'Example', description: 'A plugin for the tests.' },
	channels: { beta: { version: '1.0.0', state: 'active', availability: 'available' } },
	lifecycle: { state: 'active' },
}
const version = { did: DID, name: 'example-plugin', version: '1.0.0', artifact: { capabilities: [], sections: {} } }
const manifest = { id: 'example-plugin', name: 'Example', version: '1.0.0', capabilities: [] }

const registry: Record<string, unknown> = {
	'at.happyproto.registry.getProject': project,
	'at.happyproto.registry.listVersions': { versions: [version] },
	'at.happyproto.registry.getArtifact': manifest,
	'at.happyproto.registry.searchProjects': { projects: [project] },
}

let server: ReturnType<typeof Bun.serve>
let browser: Browser

beforeAll(async () => {
	server = Bun.serve({
		port: 0,
		hostname: '127.0.0.1',
		async fetch(request) {
			let path = shellFor(new URL(request.url).pathname) ?? new URL(request.url).pathname
			if (path.endsWith('/')) path += 'index.html'
			const file = Bun.file(DIST + decodeURIComponent(path))
			return (await file.exists()) ? new Response(file) : new Response(Bun.file(`${DIST}404.html`), { status: 404 })
		},
	})
	browser = await chromium.launch()
})

afterAll(async () => {
	await browser?.close()
	server?.stop(true)
})

async function open(cookie?: string): Promise<{ context: BrowserContext; page: Page }> {
	const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
	if (cookie) await context.addCookies([{ name: 'hp_instances', value: cookie, domain: '127.0.0.1', path: '/' }])
	await context.route('https://api.happyproto.at/xrpc/**', (route) => {
		const body = registry[new URL(route.request().url()).pathname.split('/').pop()!]
		return body ? route.fulfill({ json: body, headers: { 'access-control-allow-origin': '*' } }) : route.fulfill({ status: 404 })
	})
	const page = await context.newPage()
	await page.addInitScript(() => {
		window.open = (url?: string | URL) => {
			;(window as { opened?: string }).opened = String(url)
			return null
		}
	})
	await page.goto(`${server.url.origin}${PLUGIN}`)
	await page.locator('button[data-install]').click()
	return { context, page }
}

const opened = (page: Page) => page.evaluate(() => (window as { opened?: string }).opened)

const encode = (value: unknown) => `v1:${Buffer.from(JSON.stringify(value)).toString('base64url')}`

describe('install dialog', () => {
	test('Install shows the sheet, not just the backdrop', async () => {
		const { context, page } = await open()
		await page.waitForFunction(() => {
			const dialog = document.querySelector<HTMLDialogElement>('#dashboard-dialog')
			if (!dialog?.open || dialog.getAnimations().some((a) => a.playState === 'running')) return false
			const box = dialog.getBoundingClientRect()
			const hit = document.elementFromPoint(box.left + box.width / 2, box.top + 40)
			return getComputedStyle(dialog).opacity === '1' && box.width > 0 && dialog.contains(hit)
		})
		expect(await page.getByLabel('Instance URL').isVisible()).toBe(true)
		expect(await page.locator('[data-happyproto]').isHidden()).toBe(true)
		await context.close()
	})

	test('an instance URL gets the dashboard plugins page', async () => {
		const { context, page } = await open()
		await page.getByLabel('Instance URL').fill('https://appview.example.com')
		await page.locator('[data-dashboard-save]').click()
		expect(await opened(page)).toBe(`https://appview.example.com/dashboard/plugins/add/${encodeURIComponent(DID)}/example-plugin`)
		await context.close()
	})

	test('a plugins page URL is used as it is', async () => {
		const { context, page } = await open()
		await page.getByLabel('Instance URL').fill('https://example.com/hv/plugins')
		await page.locator('[data-dashboard-save]').click()
		expect(await opened(page)).toBe(`https://example.com/hv/plugins/add/${encodeURIComponent(DID)}/example-plugin`)
		await context.close()
	})

	test("offers the HappyProto dashboard's projects, and only those", async () => {
		const { context, page } = await open(
			encode([
				{ name: 'alpha', pluginsUrl: 'https://dashboard.happyproto.at/projects/alpha/plugins' },
				{ name: '<img src=x onerror=alert(1)>', pluginsUrl: 'https://dashboard.happyproto.at/projects/beta/plugins' },
				{ name: 'elsewhere', pluginsUrl: 'https://evil.example/projects/x/plugins' },
			]),
		)
		const projects = page.locator('[data-happyproto-project]')
		expect(await projects.allTextContents()).toEqual(['alpha', '<img src=x onerror=alert(1)>'])
		expect(await page.locator('[data-happyproto] img').count()).toBe(0)
		await projects.nth(1).click()
		expect(await opened(page)).toBe(`https://dashboard.happyproto.at/projects/beta/plugins/add/${encodeURIComponent(DID)}/example-plugin`)
		expect(await page.locator('[data-install-note]').innerText()).toContain('beta')
		await context.close()
	})

	test('a malformed cookie leaves the manual field alone', async () => {
		const { context, page } = await open('v1:not-json')
		expect(await page.locator('[data-happyproto]').isHidden()).toBe(true)
		expect(await page.getByLabel('Instance URL').isVisible()).toBe(true)
		await context.close()
	})
})
