// Where Install goes: the reader's own dashboard. They give its instance URL
// once and it's kept in localStorage. Install opens the dashboard's install
// screen for the plugin, at <plugins page>/add/<did>/<name> (HappyView's core
// route plugin-install), which previews it and asks before installing
// anything. `?version=` chooses an older version there, which pins it.

export const STORAGE_KEY = 'happyview-registry:dashboard'

export interface Dashboard {
	/** What the reader typed, cleaned up, to show back to them. */
	address: string
	/** The dashboard's plugins page, with no trailing slash. */
	plugins: string
}

/**
 * Read an instance URL. An instance's own URL gets HappyView's
 * /dashboard/plugins; one whose path ends in /plugins is used as it is; one
 * elsewhere inside a dashboard (/dashboard/…, or a project's page,
 * /projects/<slug>/…) is cut back to that dashboard's plugins page. Anything
 * that isn't http(s) is refused.
 */
export function parseDashboard(input: string): Dashboard | undefined {
	const text = input.trim()
	if (!text) return undefined
	let url: URL
	try {
		url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`)
	} catch {
		return undefined
	}
	if ((url.protocol !== 'https:' && url.protocol !== 'http:') || !url.hostname || url.username || url.password) return undefined

	const path = url.pathname.replace(/\/+$/, '')
	let plugins: string
	const dashboard = /^(.*?\/dashboard)(?:\/|$)/.exec(path)
	const project = /^(.*?\/projects\/[^/]+)(?:\/|$)/.exec(path)
	if (/\/plugins$/.test(path)) plugins = path
	else if (dashboard) plugins = `${dashboard[1]}/plugins`
	else if (project) plugins = `${project[1]}/plugins`
	else plugins = `${path}/dashboard/plugins`

	return { address: `${url.origin}${path}`, plugins: `${url.origin}${plugins}` }
}

export function installUrl(dashboard: Dashboard, did: string, name: string, version?: string) {
	const url = `${dashboard.plugins}/add/${encodeURIComponent(did)}/${encodeURIComponent(name)}`
	return version ? `${url}?version=${encodeURIComponent(version)}` : url
}

export function loadDashboard(storage: Pick<Storage, 'getItem'> = localStorage): Dashboard | undefined {
	try {
		const saved = storage.getItem(STORAGE_KEY)
		return saved ? parseDashboard(saved) : undefined
	} catch {
		return undefined
	}
}

export function saveDashboard(dashboard: Dashboard | undefined, storage: Pick<Storage, 'setItem' | 'removeItem'> = localStorage) {
	try {
		if (dashboard) storage.setItem(STORAGE_KEY, dashboard.address)
		else storage.removeItem(STORAGE_KEY)
	} catch {}
}
