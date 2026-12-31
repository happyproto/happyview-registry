/** A template's page. The DID is canonical; a handle resolves to the same page. */
export const templatePath = (t: { did: string; name: string }) => `/templates/${t.did}/${t.name}/`

/** `/templates/<actor>/<name>/`, read back from a path. */
export function parseTemplatePath(path: string): { actor: string; name: string } | undefined {
	const match = /^\/templates\/([^/]+)\/([^/]+)\/?$/.exec(path)
	if (!match) return undefined
	try {
		return { actor: decodeURIComponent(match[1]!), name: decodeURIComponent(match[2]!) }
	} catch {
		return undefined
	}
}

const KINDS: Record<string, string> = { publishing: 'Publishing', events: 'Events', feeds: 'Feeds', releases: 'Releases', social: 'Social' }
export const kindLabel = (kind: string) => KINDS[kind] ?? kind

export interface Scripts {
	queries: string[]
	procedures: string[]
	other: string[]
}

/** A template's script triggers, split into the XRPCs it serves and everything else. */
export function groupScripts(triggers: string[]): Scripts {
	const out: Scripts = { queries: [], procedures: [], other: [] }
	for (const trigger of triggers) {
		if (trigger.startsWith('xrpc.query:')) out.queries.push(trigger.slice('xrpc.query:'.length))
		else if (trigger.startsWith('xrpc.procedure:')) out.procedures.push(trigger.slice('xrpc.procedure:'.length))
		else out.other.push(trigger)
	}
	for (const list of Object.values(out)) list.sort()
	return out
}
