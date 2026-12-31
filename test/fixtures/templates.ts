// Example registry answers for templates, shaped like
// at.happyproto.registry.defs#projectView and #versionView with an
// at.happyproto.template.v1 artifact, for the browser tests.
export const DID = 'did:plc:registrytest0000000000000'
const HANDLE = 'example.test'
const plugin = (name: string) => `at://${DID}/software.release.project/${name}`
const blob = { $type: 'blob', ref: { $link: 'bafkreiexample' }, mimeType: 'application/gzip', size: 18000 }
const image = { $type: 'blob', ref: { $link: 'bafkreishot' }, mimeType: 'image/png', size: 90000 }

const channel = (version: string) => ({ latest: { version, uri: `at://${DID}/software.release.version/x`, state: 'active', availability: 'available' } })

const project = (name: string, displayName: string, description: string, kind: string, keywords: string[]) => ({
	uri: `at://${DID}/software.release.project/${name}`,
	did: DID,
	handle: HANDLE,
	name,
	type: 'template',
	kind,
	sidecar: { uri: `at://${DID}/at.happyproto.registry.template/${name}` },
	publication: { uri: `at://${DID}/site.standard.publication/${name}`, name: displayName, description, url: 'https://example.test' },
	keywords,
	authors: [{ name: 'Example Author' }],
	security: [{ url: 'https://example.test/security' }],
	channels: channel('0.1.0'),
	lifecycle: { state: 'active' },
	indexedAt: '2027-01-02T10:00:00.000Z',
})

export const projects = [
	project('events', 'Events and RSVPs', 'Index calendar events and RSVPs, serve the family’s getEvent, getRSVP, and searchEvents, and write them from your app.', 'events', ['events', 'rsvp', 'calendar']),
	project('standard-site', 'Standard.site publishing', 'Index standard.site publications and documents, and read and write them from your app.', 'publishing', ['standard-site', 'publishing', 'blogging']),
	project('bookmarks', 'Bookmarks', 'Index lexicon.community bookmarks and list, create, update, and delete them.', 'social', ['bookmarks']),
]

const requires = {
	[plugin('happyview-typescript')]: '>=1.0.0',
	[plugin('happyview-db')]: '>=1.0.0',
	[plugin('happyview-record')]: '>=1.0.0',
}

export const versions: Record<string, unknown[]> = {
	events: [
		{
			uri: `at://${DID}/software.release.version/events-0.1.0`,
			did: DID,
			name: 'events',
			version: '0.1.0',
			availability: 'available',
			suspect: false,
			lifecycle: { state: 'active', installable: true, events: [] },
			indexedAt: '2027-01-02T10:00:00.000Z',
			changelog: { uri: 'at://x', title: '0.1.0', markdown: '- First release: events, RSVPs, and their counts.' },
			artifact: {
				$type: 'at.happyproto.template.v1',
				package: blob,
				templateId: 'events',
				happyview: '>=3.0.0-beta.57',
				license: 'MIT',
				requires,
				lexicons: [
					'at.happyproto.events.createEvent',
					'at.happyproto.events.createRSVP',
					'at.happyproto.events.deleteEvent',
					'at.happyproto.events.deleteRSVP',
					'at.happyproto.events.updateEvent',
					'at.happyproto.events.updateRSVP',
				],
				networkLexicons: ['community.lexicon.calendar.event', 'community.lexicon.calendar.rsvp', 'community.lexicon.calendar.getEvent', 'community.lexicon.calendar.getRSVP', 'community.lexicon.calendar.searchEvents'],
				scripts: [
					'xrpc.query:community.lexicon.calendar.getEvent',
					'xrpc.query:community.lexicon.calendar.getRSVP',
					'xrpc.query:community.lexicon.calendar.searchEvents',
					'xrpc.procedure:at.happyproto.events.createEvent',
					'xrpc.procedure:at.happyproto.events.updateEvent',
					'xrpc.procedure:at.happyproto.events.deleteEvent',
					'xrpc.procedure:at.happyproto.events.createRSVP',
					'xrpc.procedure:at.happyproto.events.updateRSVP',
					'xrpc.procedure:at.happyproto.events.deleteRSVP',
				],
				variables: [
					{
						name: 'EVENTS_URL',
						description: 'The web page for an event, with {did} and {rkey} in place of the event’s repo and record key.',
						required: true,
						default: 'https://smokesignal.events/{did}/{rkey}',
					},
				],
				clientScopes: ['include:community.lexicon.calendar.authFull'],
				screenshots: [
					{ image, width: 1280, height: 800, alt: 'An event page with its RSVP counts' },
					{ image, width: 1280, height: 800, alt: 'Search results for events' },
				],
				sections: {
					description:
						'Index the [lexicon.community](https://lexicon.community) calendar events and RSVPs your users make, the format Smoke Signal uses.\n\nAn event comes back with its record, its page, and how many RSVPs say going, interested, and not going.',
				},
			},
		},
	],
}

/** A placeholder screenshot, as the registry would serve the image blob. */
export const SCREENSHOT = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800"><rect width="1280" height="800" fill="#e9e5f5"/><rect x="80" y="80" width="1120" height="96" rx="16" fill="#c8bff0"/><rect x="80" y="216" width="720" height="40" rx="8" fill="#d8d1f5"/><rect x="80" y="280" width="560" height="40" rx="8" fill="#d8d1f5"/><rect x="80" y="380" width="340" height="300" rx="16" fill="#cfc6f2"/><rect x="460" y="380" width="340" height="300" rx="16" fill="#cfc6f2"/><rect x="840" y="380" width="340" height="300" rx="16" fill="#cfc6f2"/></svg>`
