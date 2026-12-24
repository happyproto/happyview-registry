import { describe, expect, test } from 'bun:test'
import { installUrl, loadDashboard, parseDashboard, saveDashboard, STORAGE_KEY } from './instance'

const did = 'did:plc:mo7vq4jbioxwafy5zkcc3eux'

describe('parseDashboard', () => {
	test.each([
		['appview.example.com', 'https://appview.example.com/dashboard/plugins'],
		['https://appview.example.com/', 'https://appview.example.com/dashboard/plugins'],
		['https://example.com/hv', 'https://example.com/hv/dashboard/plugins'],
		['https://example.com/hv/dashboard/lexicons?tab=x#y', 'https://example.com/hv/dashboard/plugins'],
		['https://example.com/dashboard', 'https://example.com/dashboard/plugins'],
		['https://dash.example.com/projects/my-app/lexicons', 'https://dash.example.com/projects/my-app/plugins'],
		['https://dash.example.com/projects/my-app/plugins/', 'https://dash.example.com/projects/my-app/plugins'],
		['http://localhost:3000', 'http://localhost:3000/dashboard/plugins'],
	])('%s', (input, plugins) => {
		expect(parseDashboard(input)?.plugins).toBe(plugins)
	})

	test.each(['', '   ', 'ftp://example.com', 'javascript:alert(1)', 'https://user:pw@example.com', 'https://'])('refuses %p', (input) => {
		expect(parseDashboard(input)).toBeUndefined()
	})
})

test('installUrl', () => {
	const dashboard = parseDashboard('appview.example.com')!
	expect(installUrl(dashboard, did, 'happyview-groups')).toBe(
		'https://appview.example.com/dashboard/plugins/add/did%3Aplc%3Amo7vq4jbioxwafy5zkcc3eux/happyview-groups',
	)
	expect(installUrl(dashboard, did, 'happyview-groups', '1.0.0-beta.1')).toEndWith('/happyview-groups?version=1.0.0-beta.1')
})

test('saves and loads the address', () => {
	const map = new Map<string, string>()
	const storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) }
	saveDashboard(parseDashboard('example.com/hv'), storage)
	expect(map.get(STORAGE_KEY)).toBe('https://example.com/hv')
	expect(loadDashboard(storage)?.plugins).toBe('https://example.com/hv/dashboard/plugins')
	saveDashboard(undefined, storage)
	expect(loadDashboard(storage)).toBeUndefined()
})
