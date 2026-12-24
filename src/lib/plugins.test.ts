import { expect, test } from 'bun:test'
import { compareVersions, defaultChannel, featuredVersion, matches, parsePluginPath, safeHttpUrl } from './plugins'
import { toProject, toVersion, type ProjectView } from './registry'

const project = (channels: Record<string, string>, extra: Partial<ProjectView> = {}): ProjectView => ({
	...toProject({
		did: 'did:plc:abc',
		name: 'happyview-groups',
		handle: 'happyproto.at',
		keywords: ['spaces', 'groups'],
		publication: { uri: 'at://x', name: 'Groups', description: 'Atmosphere Groups from scripts', url: 'https://x' },
		channels: Object.fromEntries(Object.entries(channels).map(([k, version]) => [k, { version, uri: '', state: 'active', availability: 'available' }])),
	})!,
	...extra,
})

test('semver order, newest first', () => {
	const sorted = ['1.0.0-beta.2', '1.0.0', '1.0.0-beta.10', '0.9.0', '1.0.0-alpha.1', '1.1.0'].sort(compareVersions)
	expect(sorted).toEqual(['1.1.0', '1.0.0', '1.0.0-beta.10', '1.0.0-beta.2', '1.0.0-alpha.1', '0.9.0'])
})

test('the default channel is the first of the usual order', () => {
	expect(defaultChannel(project({ alpha: '2.0.0-alpha.1', beta: '1.0.0-beta.4' }))?.[0]).toBe('beta')
	expect(defaultChannel(project({}))).toBeUndefined()
})

test('featuredVersion prefers the default channel, then the newest', () => {
	const versions = ['1.0.0-beta.3', '1.0.0-beta.5', '1.0.0-beta.4'].map((version) => toVersion({ did: 'did:plc:abc', name: 'n', version })!)
	expect(featuredVersion(project({ beta: '1.0.0-beta.4' }), versions)?.version).toBe('1.0.0-beta.4')
	expect(featuredVersion(project({}), versions)?.version).toBe('1.0.0-beta.5')
})

test('search matches every word across fields', () => {
	const p = project({})
	expect(matches(p, '')).toBe(true)
	expect(matches(p, 'GROUPS proto')).toBe(true)
	expect(matches(p, 'atmosphere spaces')).toBe(true)
	expect(matches(p, 'steam')).toBe(false)
})

test('parsePluginPath', () => {
	expect(parsePluginPath('/plugins/did:plc:abc/happyview-groups/')).toEqual({ actor: 'did:plc:abc', name: 'happyview-groups' })
	expect(parsePluginPath('/plugins/did%3Aplc%3Aabc/x')).toEqual({ actor: 'did:plc:abc', name: 'x' })
	expect(parsePluginPath('/plugins/view/')).toBeUndefined()
	expect(parsePluginPath('/plugins/a/b/c/')).toBeUndefined()
})

test('safeHttpUrl', () => {
	expect(safeHttpUrl('https://example.com')).toBe('https://example.com/')
	expect(safeHttpUrl('javascript:alert(1)')).toBeUndefined()
})
