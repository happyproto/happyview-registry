// The template pages in a real browser, against the built site in dist/ and
// a stand-in registry. Run `bun run build` first.
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { chromium, type Browser, type Page } from 'playwright-core'
import { DID, projects, SCREENSHOT, versions } from './fixtures/templates'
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

const seen: URL[] = []

async function open(path: string): Promise<Page> {
	const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
	await context.route('https://api.happyproto.at/xrpc/**', (route) => {
		const url = new URL(route.request().url())
		seen.push(url)
		const cors = { 'access-control-allow-origin': '*' }
		const q = url.searchParams
		switch (url.pathname.split('/').pop()) {
			case 'at.happyproto.registry.searchProjects':
				return route.fulfill({ json: { projects: q.get('type') === 'template' ? projects : [] }, headers: cors })
			case 'at.happyproto.registry.getProject': {
				const found = projects.find((p) => p.name === q.get('name'))
				return found ? route.fulfill({ json: found, headers: cors }) : route.fulfill({ status: 400, json: { error: 'ProjectNotFound' }, headers: cors })
			}
			case 'at.happyproto.registry.listVersions':
				return route.fulfill({ json: { versions: versions[q.get('name') ?? ''] ?? [] }, headers: cors })
			case 'at.happyproto.registry.getArtifact':
				return route.fulfill({ body: SCREENSHOT, contentType: 'image/svg+xml', headers: cors })
		}
		return route.fulfill({ status: 404, headers: cors })
	})
	const page = await context.newPage()
	await page.goto(`${server.url.origin}${path}`)
	return page
}

describe('templates', () => {
	test('the list shows every template, and filters by kind', async () => {
		const page = await open('/templates/')
		await page.locator('.reg-card').first().waitFor()
		expect(await page.locator('.reg-card .hv-row-title').allTextContents()).toEqual(['Events and RSVPs', 'Standard.site publishing', 'Bookmarks'])
		expect(seen.some((u) => u.searchParams.get('type') === 'template')).toBe(true)
		await page.locator('[data-filter=type] button', { hasText: 'Publishing' }).click()
		expect(await page.locator('.reg-card .hv-row-title').allTextContents()).toEqual(['Standard.site publishing'])
		expect(new URL(page.url()).searchParams.get('type')).toBe('publishing')
		expect(await page.locator('.reg-card a').getAttribute('href')).toBe(`/templates/${DID}/standard-site/`)
		await page.context().close()
	})

	test('a handle in the address resolves to the DID page with what the template adds', async () => {
		const page = await open('/templates/example.test/events/')
		await page.locator('h1', { hasText: 'Events and RSVPs' }).waitFor()
		expect(new URL(page.url()).pathname).toBe(`/templates/${DID}/events/`)
		expect(await page.title()).toBe('Events and RSVPs · HappyView templates')
		const facts = await page.locator('.reg-facts').innerText()
		expect(facts).toContain('Events')
		expect(facts).toContain('>=3.0.0-beta.57')
		expect(await page.locator('.reg-shots img').count()).toBe(2)
		expect(await page.locator('a[download]').getAttribute('download')).toBe('events-0.1.0.tar.gz')

		await page.locator('#template-tab-contents').click()
		const contents = page.locator('[data-panel=contents]')
		expect(await contents.innerText()).toContain('community.lexicon.calendar.searchEvents')
		expect(await contents.locator('a[href*="/plugins/"]').first().getAttribute('href')).toBe(`/plugins/${DID}/happyview-db/`)
		expect(await contents.locator('.reg-secret').innerText()).toContain('EVENTS_URL')
		await page.context().close()
	})

	test('a template asked for as a plugin goes to its template page', async () => {
		const page = await open(`/plugins/${DID}/events/`)
		await page.waitForURL(`**/templates/${DID}/events/`)
		await page.locator('h1', { hasText: 'Events and RSVPs' }).waitFor()
		await page.context().close()
	})

	test('an unknown template says so', async () => {
		const page = await open(`/templates/${DID}/nope/`)
		await page.locator('h1', { hasText: 'No such template' }).waitFor()
		await page.context().close()
	})
})
