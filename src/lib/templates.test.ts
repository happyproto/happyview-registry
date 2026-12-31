import { expect, test } from 'bun:test'
import { artifactUrl, toProject, toVersion } from './registry'
import { groupScripts, parseTemplatePath, templatePath } from './templates'

const ARTIFACT = {
	$type: 'at.happyproto.template.v1',
	templateId: 'events',
	happyview: '>=3.0.0-beta.57',
	license: 'MIT',
	requires: {
		'at://did:plc:hp/software.release.project/happyview-typescript': '>=1.0.0',
		'at://did:plc:hp/software.release.project/happyview-db': '>=1.0.0',
		'https://elsewhere': '>=1.0.0',
	},
	lexicons: ['at.happyproto.events.createEvent'],
	networkLexicons: ['community.lexicon.calendar.event'],
	scripts: ['xrpc.query:community.lexicon.calendar.getEvent', 'xrpc.procedure:at.happyproto.events.createEvent', 'job:nightly'],
	variables: [{ name: 'EVENTS_URL', description: 'Where.', required: true, default: 'https://x/{did}' }, { description: 'no name' }],
	clientScopes: ['include:community.lexicon.calendar.authFull'],
	screenshots: [{ image: {}, width: 1200, height: 800, alt: 'An event' }, { image: {} }],
	sections: { description: 'Events.' },
}

test('a template artifact reads into its facts', () => {
	const v = toVersion({ did: 'did:plc:hp', name: 'events', version: '0.1.0', artifact: ARTIFACT })!
	expect(v.artifact).toBeUndefined()
	const t = v.template!
	expect(t.requires).toEqual([
		{ did: 'did:plc:hp', name: 'happyview-db', version: '>=1.0.0' },
		{ did: 'did:plc:hp', name: 'happyview-typescript', version: '>=1.0.0' },
	])
	expect(t.variables).toEqual([{ name: 'EVENTS_URL', description: 'Where.', required: true, default: 'https://x/{did}' }])
	expect(t.screenshots).toEqual([{ width: 1200, height: 800, alt: 'An event' }])
	expect(t.sections.description).toBe('Events.')
})

test('a plugin artifact is not read as a template', () => {
	const v = toVersion({ did: 'did:plc:hp', name: 'db', version: '1.0.0', artifact: { $type: 'at.happyproto.plugin.v1', capabilities: ['wasi:clock'], sections: {} } })!
	expect(v.template).toBeUndefined()
	expect(v.artifact?.capabilities).toEqual(['wasi:clock'])
})

test('a project says whether it is a template, and its kind', () => {
	expect(toProject({ did: 'did:plc:hp', name: 'events', type: 'template', kind: 'events', publication: {} })).toMatchObject({ type: 'template', kind: 'events' })
	expect(toProject({ did: 'did:plc:hp', name: 'db', publication: {} })).toMatchObject({ type: 'plugin', kind: undefined })
})

test('scripts split into queries, procedures, and the rest', () => {
	expect(groupScripts(ARTIFACT.scripts)).toEqual({
		queries: ['community.lexicon.calendar.getEvent'],
		procedures: ['at.happyproto.events.createEvent'],
		other: ['job:nightly'],
	})
})

test('template paths round-trip', () => {
	const path = templatePath({ did: 'did:plc:hp', name: 'events' })
	expect(path).toBe('/templates/did:plc:hp/events/')
	expect(parseTemplatePath(path)).toEqual({ actor: 'did:plc:hp', name: 'events' })
	expect(parseTemplatePath('/plugins/did:plc:hp/events/')).toBeUndefined()
})

test('a screenshot is served by getArtifact', () => {
	const url = new URL(artifactUrl({ did: 'did:plc:hp', name: 'events', version: '0.1.0' }, 'screenshot', 1))
	expect(url.pathname).toBe('/xrpc/at.happyproto.registry.getArtifact')
	expect(Object.fromEntries(url.searchParams)).toEqual({ did: 'did:plc:hp', name: 'events', version: '0.1.0', kind: 'screenshot', index: '1' })
})
