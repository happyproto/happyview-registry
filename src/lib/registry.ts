// Reads from the HappyView registry, in the browser, at page load. The shapes
// are at.happyproto.registry.defs#projectView and #versionView (lexicons repo,
// lexicons/at/happyproto/registry/), a template's artifact is
// at.happyproto.template.v1, and a plugin's manifest is its own manifest.json,
// served by getArtifact.

export const REGISTRY_URL = 'https://api.happyproto.at/xrpc/'

export type ProjectType = 'plugin' | 'template'
export type PluginType = 'auth' | 'library' | 'interpreter'
export type LifecycleState = 'active' | 'deprecated' | 'unavailable' | 'retired'
export type Availability = 'available' | 'pending' | 'deletedAtSource'

export interface Author {
	name: string
	url?: string
	email?: string
}

export interface Lifecycle {
	state: LifecycleState | (string & {})
	installable?: boolean
	supersededBy?: string
	reason?: string
}

export interface ChannelRef {
	version: string
	uri: string
	state: LifecycleState | (string & {})
	availability: Availability | (string & {})
}

export interface Publication {
	uri: string
	name: string
	description?: string
	url: string
}

export interface Changelog {
	uri: string
	title: string
	markdown: string
}

export interface ProjectView {
	uri: string
	did: string
	handle?: string
	name: string
	publication: Publication
	type: ProjectType
	pluginType: PluginType | (string & {})
	kind?: string
	keywords: string[]
	authors: Author[]
	channels: Record<string, ChannelRef>
	lifecycle: Lifecycle
	indexedAt: string
}

export interface Sections {
	description?: string
	installation?: string
	security?: string
}

export interface Artifact {
	apiVersion?: string
	capabilities: string[]
	license?: string
	namespace?: string
	sections: Sections
}

export interface Variable {
	name: string
	description: string
	required: boolean
	default?: string
}

export interface Screenshot {
	width: number
	height: number
	alt?: string
}

/** A plugin a template needs: its project, and the versions it accepts. */
export interface Requirement {
	did: string
	name: string
	version: string
}

export interface TemplateArtifact {
	templateId: string
	happyview: string
	license: string
	requires: Requirement[]
	lexicons: string[]
	networkLexicons: string[]
	scripts: string[]
	variables: Variable[]
	clientScopes: string[]
	screenshots: Screenshot[]
	sections: Sections
}

export interface VersionView {
	uri: string
	did: string
	name: string
	version: string
	availability: Availability | (string & {})
	suspect: boolean
	lifecycle: Lifecycle
	artifact?: Artifact
	template?: TemplateArtifact
	changelog?: Changelog
	indexedAt: string
}

export interface Secret {
	key: string
	name: string
	description?: string
}

export interface Dependency {
	id: string
	version: string
}

export interface Lexicon {
	id: string
	[key: string]: unknown
}

export interface Manifest {
	id: string
	name: string
	version: string
	api_version?: string
	plugin_type: PluginType | (string & {})
	description?: string
	icon_url?: string
	capabilities: string[]
	allowed_hosts: string[]
	required_secrets: Secret[]
	dependencies: Dependency[]
	lexicons: Lexicon[]
	record_scripts: string[]
	auth_type?: string
	language_id?: string
	extensions?: string[]
}

export class RegistryError extends Error {
	override name = 'RegistryError'
	constructor(message: string, readonly status?: number) {
		super(message)
	}
}

type Params = Record<string, string | number | boolean | undefined>
type Fetch = (input: URL, init: RequestInit) => Promise<Response>

const MAX_PAGES = 50
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isString = (v: unknown): v is string => typeof v === 'string' && v !== ''
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter(isString) : [])

export function createRegistry(base = REGISTRY_URL, doFetch: Fetch = (input, init) => fetch(input, init)) {
	async function get(nsid: string, params: Params, signal?: AbortSignal): Promise<Response> {
		const url = new URL(nsid, base)
		for (const [key, value] of Object.entries(params))
			if (value !== undefined) url.searchParams.set(key, String(value))
		let last: unknown
		for (let attempt = 0; attempt < 3; attempt++) {
			if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 500 * attempt))
			try {
				const response = await doFetch(url, { headers: { accept: 'application/json' }, signal })
				if (response.ok) return response
				if (response.status !== 429 && response.status < 500)
					throw new RegistryError(`The registry answered ${response.status}.`, response.status)
				last = new RegistryError(`The registry answered ${response.status}.`, response.status)
			} catch (err) {
				if (err instanceof RegistryError || signal?.aborted) throw err
				last = err
			}
		}
		throw last instanceof RegistryError ? last : new RegistryError('The registry is unreachable.')
	}

	async function json(nsid: string, params: Params, signal?: AbortSignal): Promise<Record<string, unknown>> {
		const body: unknown = await (await get(nsid, params, signal)).json()
		if (!isObject(body)) throw new RegistryError(`${nsid} returned something other than an object.`)
		return body
	}

	async function paged(nsid: string, params: Params, key: string, signal?: AbortSignal): Promise<unknown[]> {
		const items: unknown[] = []
		let cursor: string | undefined
		for (let page = 0; page < MAX_PAGES; page++) {
			const body = await json(nsid, { ...params, limit: 100, cursor }, signal)
			const list = body[key]
			if (!Array.isArray(list)) throw new RegistryError(`${nsid} returned no ${key}.`)
			items.push(...list)
			if (!isString(body.cursor) || body.cursor === cursor) return items
			cursor = body.cursor
		}
		return items
	}

	return {
		async searchProjects(type: ProjectType = 'plugin', signal?: AbortSignal): Promise<ProjectView[]> {
			const list = await paged('at.happyproto.registry.searchProjects', { type, includeRetired: true }, 'projects', signal)
			return list.flatMap((p) => {
				const project = toProject(p)
				return project ? [project] : []
			})
		},

		async getProject(actor: string, name: string, signal?: AbortSignal): Promise<ProjectView> {
			const project = toProject(await json('at.happyproto.registry.getProject', { actor, name }, signal))
			if (!project) throw new RegistryError('The registry returned a project it could not describe.')
			return project
		},

		async listVersions(did: string, name: string, signal?: AbortSignal): Promise<VersionView[]> {
			const list = await paged('at.happyproto.registry.listVersions', { did, name }, 'versions', signal)
			return list.flatMap((v) => {
				const version = toVersion(v)
				return version ? [version] : []
			})
		},

		async getManifest(did: string, name: string, version: string, signal?: AbortSignal): Promise<Manifest> {
			const response = await get('at.happyproto.registry.getArtifact', { did, name, version, kind: 'manifest' }, signal)
			return toManifest(await response.json())
		},
	}
}

export type Registry = ReturnType<typeof createRegistry>

/** Where getArtifact serves one of a version's blobs, such as a screenshot. */
export function artifactUrl(v: { did: string; name: string; version: string }, kind: 'package' | 'screenshot', index?: number, base = REGISTRY_URL): string {
	const url = new URL('at.happyproto.registry.getArtifact', base)
	url.searchParams.set('did', v.did)
	url.searchParams.set('name', v.name)
	url.searchParams.set('version', v.version)
	url.searchParams.set('kind', kind)
	if (index !== undefined) url.searchParams.set('index', String(index))
	return url.href
}

export function toProject(p: unknown): ProjectView | undefined {
	if (!isObject(p) || !isString(p.did) || !isString(p.name) || !isObject(p.publication)) return undefined
	const publication = p.publication
	const lifecycle = isObject(p.lifecycle) && isString(p.lifecycle.state) ? (p.lifecycle as unknown as Lifecycle) : { state: 'active' }
	const channels: Record<string, ChannelRef> = {}
	if (isObject(p.channels))
		for (const [key, ref] of Object.entries(p.channels))
			if (isObject(ref) && isString(ref.version)) channels[key] = ref as unknown as ChannelRef
	return {
		uri: isString(p.uri) ? p.uri : '',
		did: p.did,
		handle: isString(p.handle) && p.handle !== 'handle.invalid' ? p.handle : undefined,
		name: p.name,
		publication: {
			uri: isString(publication.uri) ? publication.uri : '',
			name: isString(publication.name) ? publication.name : p.name,
			description: isString(publication.description) ? publication.description : undefined,
			url: isString(publication.url) ? publication.url : '',
		},
		type: p.type === 'template' ? 'template' : 'plugin',
		pluginType: isString(p.pluginType) ? p.pluginType : 'library',
		kind: isString(p.kind) ? p.kind : undefined,
		keywords: strings(p.keywords),
		authors: Array.isArray(p.authors) ? (p.authors.filter((a) => isObject(a) && isString(a.name)) as unknown as Author[]) : [],
		channels,
		lifecycle,
		indexedAt: isString(p.indexedAt) ? p.indexedAt : '',
	}
}

export function toVersion(v: unknown): VersionView | undefined {
	if (!isObject(v) || !isString(v.did) || !isString(v.name) || !isString(v.version)) return undefined
	const raw = isObject(v.artifact) ? v.artifact : undefined
	const template = raw?.$type === 'at.happyproto.template.v1' ? toTemplate(raw) : undefined
	const a = template ? undefined : raw
	const sections = a && isObject(a.sections) ? a.sections : {}
	const changelog = isObject(v.changelog) && typeof v.changelog.markdown === 'string' ? (v.changelog as unknown as Changelog) : undefined
	return {
		uri: isString(v.uri) ? v.uri : '',
		did: v.did,
		name: v.name,
		version: v.version,
		availability: isString(v.availability) ? v.availability : 'available',
		suspect: v.suspect === true,
		lifecycle: isObject(v.lifecycle) && isString(v.lifecycle.state) ? (v.lifecycle as unknown as Lifecycle) : { state: 'active' },
		artifact: a && {
			apiVersion: isString(a.apiVersion) ? a.apiVersion : undefined,
			capabilities: strings(a.capabilities),
			license: isString(a.license) ? a.license : undefined,
			namespace: isString(a.namespace) ? a.namespace : undefined,
			sections: {
				description: isString(sections.description) ? sections.description : undefined,
				installation: isString(sections.installation) ? sections.installation : undefined,
				security: isString(sections.security) ? sections.security : undefined,
			},
		},
		template,
		changelog,
		indexedAt: isString(v.indexedAt) ? v.indexedAt : '',
	}
}

const toSections = (v: unknown): Sections => {
	const s = isObject(v) ? v : {}
	return {
		description: isString(s.description) ? s.description : undefined,
		installation: isString(s.installation) ? s.installation : undefined,
		security: isString(s.security) ? s.security : undefined,
	}
}

const PROJECT_URI = /^at:\/\/([^/]+)\/software\.release\.project\/([^/]+)$/

export function toTemplate(a: Record<string, unknown>): TemplateArtifact {
	const requires: Requirement[] = []
	if (isObject(a.requires))
		for (const [uri, version] of Object.entries(a.requires)) {
			const match = PROJECT_URI.exec(uri)
			if (match && isString(version)) requires.push({ did: match[1]!, name: match[2]!, version })
		}
	const records = (v: unknown) => (Array.isArray(v) ? v.filter(isObject) : [])
	return {
		templateId: isString(a.templateId) ? a.templateId : '',
		happyview: isString(a.happyview) ? a.happyview : '',
		license: isString(a.license) ? a.license : '',
		requires: requires.sort((x, y) => x.name.localeCompare(y.name)),
		lexicons: strings(a.lexicons),
		networkLexicons: strings(a.networkLexicons),
		scripts: strings(a.scripts),
		variables: records(a.variables)
			.filter((x) => isString(x.name))
			.map((x) => ({
				name: x.name as string,
				description: typeof x.description === 'string' ? x.description : '',
				required: x.required === true,
				default: typeof x.default === 'string' ? x.default : undefined,
			})),
		clientScopes: strings(a.clientScopes),
		screenshots: records(a.screenshots)
			.filter((x) => typeof x.width === 'number' && typeof x.height === 'number')
			.map((x) => ({ width: x.width as number, height: x.height as number, alt: isString(x.alt) ? x.alt : undefined })),
		sections: toSections(a.sections),
	}
}

export function toManifest(m: unknown): Manifest {
	if (!isObject(m) || !isString(m.id)) throw new RegistryError('The manifest is not a plugin manifest.')
	const records = <T>(v: unknown, keep: (x: Record<string, unknown>) => boolean): T[] =>
		Array.isArray(v) ? (v.filter((x) => isObject(x) && keep(x)) as unknown as T[]) : []
	return {
		id: m.id,
		name: isString(m.name) ? m.name : m.id,
		version: isString(m.version) ? m.version : '',
		api_version: isString(m.api_version) ? m.api_version : undefined,
		plugin_type: isString(m.plugin_type) ? m.plugin_type : 'library',
		description: isString(m.description) ? m.description : undefined,
		icon_url: isString(m.icon_url) ? m.icon_url : undefined,
		capabilities: strings(m.capabilities),
		allowed_hosts: strings(m.allowed_hosts),
		required_secrets: records<Secret>(m.required_secrets, (s) => isString(s.key)).map(({ key, name, description }) => ({ key, name: name || key, description })),
		dependencies: records<Dependency>(m.dependencies, (d) => isString(d.id)),
		lexicons: records<Lexicon>(m.lexicons, (l) => isString(l.id)),
		record_scripts: strings(m.record_scripts),
		auth_type: isString(m.auth_type) ? m.auth_type : undefined,
		language_id: isString(m.language_id) ? m.language_id : undefined,
		extensions: Array.isArray(m.extensions) ? strings(m.extensions) : undefined,
	}
}
