// The operator-facing text for each capability, from the plugin SDK reference
// (happyview-docs, src/content/docs/docs/reference/plugin-sdk.md).

export type Risk = 'low' | 'medium' | 'high' | 'critical'

export interface Capability {
	risk: Risk
	description: string
}

export const CAPABILITIES: Record<string, Capability> = {
	'secrets:read': { risk: 'low', description: "Read the secrets you configure for this plugin." },
	'kv:read': { risk: 'low', description: "Read its own key-value storage." },
	'kv:write': { risk: 'low', description: "Write to its own key-value storage (1 MB per scope)." },
	'records:read': { risk: 'medium', description: "Look up indexed AT Protocol records." },
	'records:write': { risk: 'high', description: "Write to this instance's record index directly, bypassing the network. This can replace the body of a record that arrived from the network while its CID and indexed time stay as the network set them." },
	'network:request': { risk: 'medium', description: "Make HTTP requests, only to the hosts it lists. Redirects are not followed." },
	'network:request:defined': { risk: 'medium', description: "Make HTTP requests only to the hosts you list for this plugin in its settings. Redirects are not followed." },
	'network:request:unrestricted': { risk: 'high', description: "Make HTTP requests to any host on the internet, including internal services this server can reach." },
	'library:call': { risk: 'medium', description: "Call other installed library plugins, which run with their own permissions (not this plugin's)." },
	'database:read': { risk: 'high', description: "Run arbitrary read-only SQL against indexed records, labels, lexicons, jobs, and space data. Internal auth, secret, and key tables are blocked." },
	'database:write': { risk: 'critical', description: "Run arbitrary SQL, including INSERT, UPDATE, DELETE, and DROP, against indexed records, labels, lexicons, jobs, and space data. This can destroy your index." },
	'caller:read': { risk: 'medium', description: "Read from the AT Protocol network as the user who ran the script." },
	'caller:email': { risk: 'high', description: "Read the email address of the user who ran the script, and whether it is confirmed, from their PDS, whenever their sign-in granted this instance access to it." },
	'caller:write': { risk: 'high', description: "Create, update, and delete records in the user's own repository and upload blobs to it." },
	'caller:call': { risk: 'critical', description: "Call any XRPC procedure as the user, including ones that change their account. A procedure this instance does not serve is forwarded to the NSID's authority without the user's credentials." },
	'caller:proxy': { risk: 'critical', description: "Have the user's PDS call any service the plugin names, as the user. The service accepts each call as the user's own request, and can act on it with whatever that service lets the user do." },
	'blobs:read': { risk: 'medium', description: "Read any byte content this instance stores, and its media type and size, given its content address." },
	'blobs:write': { risk: 'medium', description: "Store byte content in this instance's database, consuming disk without limit other than the instance's own. Content is addressed by its hash, so a write cannot replace or alter content already stored." },
	'atproto:read': { risk: 'medium', description: "Resolve any DID's document and service endpoints, download blobs from any repo on the network, look up labels applied to any URI, and verify this instance's attestation signatures." },
	'attest:sign': { risk: 'high', description: "Sign records with this instance's attestation key, producing a signature that asserts this instance vouches for the content." },
	'linked_repos:use': { risk: 'high', description: "Write records and upload blobs through any repo an admin has linked to this instance, within the scopes that admin granted, and call any XRPC method through it, which only that repo's PDS constrains." },
	'jobs:create': { risk: 'medium', description: "Enqueue background jobs as the user who ran the script, optionally carrying that user's PDS session into the job." },
	'jobs:read': { risk: 'low', description: "Read background jobs the user who ran the script created." },
	'jobs:read_any': { risk: 'high', description: "Read every background job on this instance, including other users' job input and results." },
	'spaces:read': { risk: 'high', description: "Read spaces' members and records regardless of each space's read policy, and read any space the user who ran the script belongs to, wherever it is hosted, with its writers and records." },
	'spaces:write': { risk: 'high', description: "Create spaces, write records in any space wherever it is hosted, and manage spaces' members and invites, as the user who ran the script and with that user's access." },
	'script:host': { risk: 'low', description: "Log, report progress, check for a stop request, wait, and load the project's own modules on behalf of the script run it is inside; the host supplies the run's identity, job, and files." },
	'script:test': { risk: 'low', description: "Fire this project's triggers, mock its libraries, and record results, only while the test command runs one of its test files." },
	'record_scripts:shipped': { risk: 'medium', description: "Run its own script on records in the collections whose lexicons it installs, before yours. It can change or drop those records before they are stored." },
	'record_scripts:named': { risk: 'high', description: "Run its own script on records in the collections it names, before yours, once you install their lexicons. It can change or drop those records before they are stored." },
	'record_scripts:any': { risk: 'critical', description: "Run its own script on every record this instance indexes, in any collection, before yours. It can change or drop any record before it is stored." },
	'wasi:clock': { risk: 'low', description: "Read the wall clock." },
	'wasi:random': { risk: 'low', description: "Read secure random numbers." },
	'wasi:stdio': { risk: 'medium', description: "Write to this instance's plugin log." },
}

export const riskTone = (risk: Risk) =>
	({ low: 'neutral', medium: 'accent', high: 'warning', critical: 'danger' } as const)[risk]

export const capability = (name: string): Capability | undefined => Object.hasOwn(CAPABILITIES, name) ? CAPABILITIES[name] : undefined

const ORDER: Risk[] = ['critical', 'high', 'medium', 'low']
const weight = (name: string) => {
	const known = capability(name)
	return known ? ORDER.indexOf(known.risk) : -1
}

/** Capabilities worst risk first, as the dashboard lists them; unknown ones lead. */
export const byRisk = (names: string[]) => [...names].sort((a, b) => weight(a) - weight(b) || a.localeCompare(b))
