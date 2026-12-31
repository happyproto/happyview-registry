import { expect, test } from 'bun:test'
import { createRegistry, RegistryError, toManifest } from './registry'

const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

test('searchProjects follows cursors and drops malformed projects', async () => {
	const seen: string[] = []
	const registry = createRegistry('https://registry.test/xrpc/', async (url) => {
		seen.push(url.search)
		const cursor = url.searchParams.get('cursor')
		if (!cursor) return respond({ cursor: 'a', projects: [{ did: 'did:plc:a', name: 'one', publication: { name: 'One' } }, { nope: true }] })
		return respond({ projects: [{ did: 'did:plc:b', name: 'two', publication: {}, handle: 'handle.invalid' }] })
	})
	const projects = await registry.searchProjects()
	expect(projects.map((p) => p.name)).toEqual(['one', 'two'])
	expect(projects[1]!.handle).toBeUndefined()
	expect(projects[1]!.publication.name).toBe('two')
	expect(seen[0]).toContain('includeRetired=true')
	expect(seen[0]).toContain('type=plugin')
})

test('searchProjects asks for templates by type', async () => {
	let search = ''
	const registry = createRegistry('https://registry.test/xrpc/', async (url) => {
		search = url.search
		return respond({ projects: [] })
	})
	await registry.searchProjects('template')
	expect(new URL(`https://x/${search}`).searchParams.get('type')).toBe('template')
})

test('a 400 is not retried and carries its status', async () => {
	let calls = 0
	const registry = createRegistry('https://registry.test/xrpc/', async () => {
		calls++
		return respond({ error: 'ProjectNotFound' }, 400)
	})
	const err = await registry.getProject('did:plc:a', 'x').catch((e: unknown) => e)
	expect(err).toBeInstanceOf(RegistryError)
	expect((err as RegistryError).status).toBe(400)
	expect(calls).toBe(1)
})

test('a 503 is retried', async () => {
	let calls = 0
	const registry = createRegistry('https://registry.test/xrpc/', async () => (++calls < 2 ? respond({}, 503) : respond({ did: 'did:plc:a', name: 'x', publication: {} })))
	expect((await registry.getProject('did:plc:a', 'x')).name).toBe('x')
	expect(calls).toBe(2)
})

test('toManifest keeps secret names and drops anything else', () => {
	const m = toManifest({
		id: 'happyview-auth-steam',
		capabilities: ['secrets:read', 7],
		required_secrets: [{ key: 'PLUGIN_X_KEY', name: 'Key', description: 'Get it there', value: 'leak' }, { name: 'no key' }],
		lexicons: [{ id: 'org.x.y', defs: {} }, { defs: {} }],
	})
	expect(m.capabilities).toEqual(['secrets:read'])
	expect(m.required_secrets).toEqual([{ key: 'PLUGIN_X_KEY', name: 'Key', description: 'Get it there' }])
	expect(m.lexicons.map((l) => l.id)).toEqual(['org.x.y'])
	expect(m.allowed_hosts).toEqual([])
})
