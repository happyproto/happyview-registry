// The HappyProto dashboard's hp_instances cookie lists the signed-in account's
// projects, which the install dialog offers. Any page on happyproto.at can
// write it, so every entry is checked and only plugins pages on the dashboard
// itself get through.

export const INSTANCES_COOKIE = 'hp_instances'
export const HAPPYPROTO_DASHBOARD = 'https://dashboard.happyproto.at'

const VERSION = 'v1:'
const MAX_INSTANCES = 20
const MAX_NAME = 100
const SLUG = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/

export interface HappyProtoInstance {
	name: string
	pluginsUrl: string
}

/** A HappyProto project's slug, from its plugins page's URL. */
export function projectSlug(href: string): string | undefined {
	let url: URL
	try {
		url = new URL(href)
	} catch {
		return undefined
	}
	if (url.origin !== HAPPYPROTO_DASHBOARD || url.username || url.password || url.search || url.hash) return undefined
	const slug = /^\/projects\/([^/]+)\/plugins$/.exec(url.pathname)?.[1]
	return slug && SLUG.test(slug) ? slug : undefined
}

function toInstance(value: unknown): HappyProtoInstance | undefined {
	if (typeof value !== 'object' || value === null) return undefined
	const { name, pluginsUrl } = value as Record<string, unknown>
	if (typeof name !== 'string' || typeof pluginsUrl !== 'string') return undefined
	const label = name.trim()
	if (!label || label.length > MAX_NAME || /\p{Cc}/u.test(label)) return undefined
	const slug = projectSlug(pluginsUrl)
	return slug ? { name: label, pluginsUrl: `${HAPPYPROTO_DASHBOARD}/projects/${slug}/plugins` } : undefined
}

function decode(base64url: string): unknown {
	const binary = atob(base64url.replace(/-/g, '+').replace(/_/g, '/'))
	return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (c) => c.charCodeAt(0))))
}

/** The projects in a `document.cookie` string; none when the cookie is missing or malformed. */
export function readInstances(cookie: string): HappyProtoInstance[] {
	const value = cookie
		.split(/;\s*/)
		.find((part) => part.startsWith(`${INSTANCES_COOKIE}=`))
		?.slice(INSTANCES_COOKIE.length + 1)
	if (!value?.startsWith(VERSION)) return []
	let data: unknown
	try {
		data = decode(value.slice(VERSION.length))
	} catch {
		return []
	}
	if (!Array.isArray(data)) return []
	const seen = new Set<string>()
	const instances: HappyProtoInstance[] = []
	for (const entry of data.slice(0, MAX_INSTANCES)) {
		const instance = toInstance(entry)
		if (!instance || seen.has(instance.pluginsUrl)) continue
		seen.add(instance.pluginsUrl)
		instances.push(instance)
	}
	return instances
}
