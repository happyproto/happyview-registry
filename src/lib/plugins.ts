import type { ChannelRef, ProjectView, VersionView } from './registry'

export type Tone = 'success' | 'warning' | 'danger' | 'neutral' | 'accent'

/** A plugin's page. The DID is canonical; a handle resolves to the same page. */
export const pluginPath = (p: { did: string; name: string }) => `/plugins/${p.did}/${p.name}/`

/** `/plugins/<actor>/<name>/`, read back from a path. */
export function parsePluginPath(path: string): { actor: string; name: string } | undefined {
	const match = /^\/plugins\/([^/]+)\/([^/]+)\/?$/.exec(path)
	if (!match) return undefined
	try {
		return { actor: decodeURIComponent(match[1]!), name: decodeURIComponent(match[2]!) }
	} catch {
		return undefined
	}
}

/** A publisher-written URL, only when it is http(s); anything else is shown as text, never linked. */
export function safeHttpUrl(url: string | undefined): string | undefined {
	if (!url) return undefined
	try {
		const parsed = new URL(url)
		return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : undefined
	} catch {
		return undefined
	}
}

const TYPES: Record<string, string> = { auth: 'Auth', library: 'Library', interpreter: 'Interpreter' }
export const typeLabel = (type: string) => TYPES[type] ?? type

const STATES: Record<string, string> = { active: 'Active', deprecated: 'Deprecated', unavailable: 'Unavailable', retired: 'Retired' }
export const stateLabel = (state: string) => STATES[state] ?? state

const AVAILABILITY: Record<string, string> = { available: 'Available', pending: 'Pending', deletedAtSource: 'Deleted at source' }
export const availabilityLabel = (availability: string) => AVAILABILITY[availability] ?? availability

const STATE_TONES: Record<string, Tone> = { active: 'success', deprecated: 'warning', unavailable: 'danger', retired: 'neutral' }
export const stateTone = (state: string): Tone => STATE_TONES[state] ?? 'neutral'

const AVAILABILITY_TONES: Record<string, Tone> = { available: 'neutral', pending: 'warning', deletedAtSource: 'danger' }
export const availabilityTone = (availability: string): Tone => AVAILABILITY_TONES[availability] ?? 'neutral'

const CHANNEL_ORDER = ['latest', 'stable', 'beta', 'alpha']
const rank = (c: string) => {
	const i = CHANNEL_ORDER.indexOf(c)
	return i === -1 ? CHANNEL_ORDER.length : i
}

/** A project's channels, the usual ones first, then the rest by name. */
export const channels = (project: ProjectView): [string, ChannelRef][] =>
	Object.entries(project.channels).sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))

/** The channel an install follows by default: the first of the usual order. */
export const defaultChannel = (project: ProjectView): [string, ChannelRef] | undefined => channels(project)[0]

const parts = (version: string) => {
	const [core = '', pre] = version.split('-', 2) as [string, string | undefined]
	return { nums: core.split('.').map(Number), pre }
}

/** Semver order, newest first. */
export function compareVersions(a: string, b: string): number {
	const x = parts(a)
	const y = parts(b)
	for (let i = 0; i < 3; i++) {
		const d = (y.nums[i] ?? 0) - (x.nums[i] ?? 0)
		if (d) return d
	}
	if (x.pre === y.pre) return 0
	if (x.pre === undefined) return -1
	if (y.pre === undefined) return 1
	const xs = x.pre.split('.')
	const ys = y.pre.split('.')
	for (let i = 0; i < Math.max(xs.length, ys.length); i++) {
		const p = xs[i]
		const q = ys[i]
		if (p === undefined) return 1
		if (q === undefined) return -1
		const pn = /^\d+$/.test(p)
		const qn = /^\d+$/.test(q)
		if (pn && qn && p !== q) return Number(q) - Number(p)
		if (pn !== qn) return pn ? 1 : -1
		if (p !== q) return q.localeCompare(p)
	}
	return 0
}

/** The version a page describes: the default channel's, else the newest indexed. */
export function featuredVersion(project: ProjectView, versions: VersionView[]): VersionView | undefined {
	const channel = defaultChannel(project)?.[1].version
	return versions.find((v) => v.version === channel) ?? [...versions].sort((a, b) => compareVersions(a.version, b.version))[0]
}

/** Whether a project matches a search: its name, display name, description, keywords, and publisher. */
export function matches(project: ProjectView, query: string): boolean {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean)
	if (words.length === 0) return true
	const haystack = [project.name, project.publication.name, project.publication.description ?? '', project.handle ?? '', ...project.keywords]
		.join(' ')
		.toLowerCase()
	return words.every((word) => haystack.includes(word))
}
