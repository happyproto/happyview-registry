import { badge, fill, h, prose, type Child } from '../lib/dom'
import { byRisk, capability, riskTone, type Risk } from '../lib/capabilities'
import { renderMarkdown } from '../lib/markdown'
import {
	availabilityLabel,
	availabilityTone,
	channels,
	compareVersions,
	featuredVersion,
	parsePluginPath,
	pluginPath,
	safeHttpUrl,
	stateLabel,
	stateTone,
	typeLabel,
} from '../lib/plugins'
import { RegistryError, type Manifest, type ProjectView, type VersionView } from '../lib/registry'
import { templatePath } from '../lib/templates'
import { docs } from '../site'
import { installButton, installVersionButton } from './install'
import { registry } from './registry'
import { errorState, loadingState, notFound } from './states'

export const fact = (label: string, value: Child, wide = false) =>
	h('div', { class: wide ? 'hv-fact hv-fact--wide' : 'hv-fact' }, h('dt', null, label), h('dd', null, value))

const riskBadge = (risk: Risk) => h('span', { class: `hv-badge hv-badge--${riskTone(risk)}` }, risk)

export const mono = (text: string) => h('span', { class: 'hv-mono hv-break' }, text)

export const section = (title: string, ...body: Child[]) => h('section', { class: 'reg-section' }, h('h2', null, title), ...body)

const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium' })
export const date = (iso: string) => {
	const d = new Date(iso)
	return Number.isNaN(d.valueOf()) ? '' : dateFormat.format(d)
}

function setMeta(project: ProjectView) {
	const name = project.publication.name
	document.title = `${name} · HappyView plugins`
	const description = project.publication.description ?? `The ${project.name} plugin for HappyView.`
	document.querySelector('meta[name=description]')?.setAttribute('content', description)
	document.querySelector('meta[property="og:title"]')?.setAttribute('content', document.title)
	document.querySelector('meta[property="og:description"]')?.setAttribute('content', description)
}

/** Whether an Install button makes sense: something to install, and nothing saying not to. */
function installable(project: ProjectView) {
	const { state, installable } = project.lifecycle
	return channels(project).length > 0 && installable !== false && state !== 'retired' && state !== 'unavailable'
}

function header(project: ProjectView) {
	const publisher = project.handle ?? project.did
	return h(
		'header',
		{ class: 'hv-page-intro reg-intro' },
		h(
			'nav',
			{ class: 'hv-crumbs', 'aria-label': 'Breadcrumb' },
			h(
				'ol',
				null,
				h('li', null, h('a', { href: '/plugins/' }, 'plugins')),
				h('li', null, h('a', { href: `/plugins/?q=${encodeURIComponent(project.handle ?? '')}`, class: 'hv-mono' }, publisher)),
				h('li', null, h('span', { 'aria-current': 'page', class: 'hv-mono' }, project.name)),
			),
		),
		h(
			'div',
			{ class: 'hv-page-intro-head' },
			h('h1', { class: 'hv-page-intro-title' }, project.publication.name),
			installable(project) && h('div', { class: 'hv-page-intro-actions' }, installButton({ did: project.did, name: project.name })),
		),
		project.publication.description && h('p', { class: 'hv-page-intro-lede' }, project.publication.description),
	)
}

export function notice(project: ProjectView) {
	const { state, reason, supersededBy } = project.lifecycle
	if (channels(project).length === 0)
		return h('aside', { class: 'hv-callout reg-callout', 'data-tone': 'note' }, h('p', { class: 'hv-callout-title' }, 'No release yet'), h('div', { class: 'hv-callout-body' }, h('p', null, 'The publisher hasn’t pointed a channel at a version, so there’s nothing to install.')))
	if (state === 'active') return null
	return h(
		'aside',
		{ class: 'hv-callout reg-callout', 'data-tone': state === 'deprecated' ? 'caution' : 'danger' },
		h('p', { class: 'hv-callout-title' }, stateLabel(state)),
		h('div', { class: 'hv-callout-body' }, h('p', null, supersededBy && ['Superseded by ', mono(supersededBy), '. '], reason)),
	)
}

function facts(project: ProjectView, featured: VersionView | undefined, manifest: Manifest | undefined) {
	const artifact = featured?.artifact
	const channelList = channels(project)
	return h(
		'dl',
		{ class: 'hv-facts hv-facts--two reg-facts' },
		fact('Name', mono(project.name)),
		fact('Type', typeLabel(project.pluginType)),
		artifact?.namespace && fact('Script module', mono(artifact.namespace)),
		manifest?.language_id && fact('Language', mono(manifest.language_id)),
		manifest?.extensions?.length && fact('Runs', manifest.extensions.map((e) => `.${e}`).join(', ')),
		manifest?.auth_type && fact('Sign-in', manifest.auth_type === 'api_key' ? 'API key' : manifest.auth_type === 'openid' ? 'OpenID' : 'OAuth 2'),
		fact(
			'Channels',
			channelList.length === 0
				? 'None'
				: h(
						'ul',
						{ class: 'reg-inline', role: 'list' },
						channelList.map(([name, ref]) =>
							h('li', null, h('span', { class: 'hv-muted' }, name), ' ', mono(ref.version), ref.state !== 'active' && [' ', badge(stateLabel(ref.state).toLowerCase(), stateTone(ref.state))]),
						),
					),
		),
		artifact?.license && fact('License', artifact.license),
		fact('Publisher', h('span', { class: 'reg-publisher' }, project.handle && h('span', null, project.handle), mono(project.did)), true),
		project.authors.length > 0 &&
			fact(
				project.authors.length === 1 ? 'Author' : 'Authors',
				h('ul', { class: 'reg-inline', role: 'list' }, project.authors.map((a) => h('li', null, safeHttpUrl(a.url) ? h('a', { href: safeHttpUrl(a.url), rel: 'nofollow ugc' }, a.name) : a.name))),
			),
		project.keywords.length > 0 && fact('Keywords', h('ul', { class: 'reg-inline', role: 'list' }, project.keywords.map((k) => h('li', null, h('a', { href: `/plugins/?q=${encodeURIComponent(k)}` }, k))))),
	)
}

function overview(project: ProjectView, featured: VersionView | undefined) {
	const sections = featured?.artifact?.sections
	const body: Child[] = []
	if (sections?.description) body.push(prose(renderMarkdown(sections.description, 1)))
	else body.push(h('p', { class: 'hv-muted' }, 'The publisher hasn’t written more than the summary above.'))
	if (sections?.installation) body.push(section('Installation', prose(renderMarkdown(sections.installation, 2))))
	return body
}

function hosts(manifest: Manifest, caps: string[]): Child {
	if (caps.includes('network:request:unrestricted')) return section('Hosts it can reach', h('p', null, 'Any host on the internet, including internal services the instance can reach.'))
	if (caps.includes('network:request:defined')) return section('Hosts it can reach', h('p', null, 'Only the hosts you list for it in its settings.'))
	if (!caps.includes('network:request')) return null
	return section(
		'Hosts it can reach',
		manifest.allowed_hosts.length === 0 ? h('p', null, 'None listed.') : h('ul', { class: 'reg-list', role: 'list' }, manifest.allowed_hosts.map((host) => h('li', null, mono(host)))),
	)
}

function capabilities(caps: string[]) {
	return section(
		'Capabilities',
		caps.length === 0
			? h('p', null, 'None. It runs with no access to the instance or the network.')
			: h(
					'div',
					{ class: 'hv-table-wrap' },
					h(
						'table',
						{ class: 'hv-table hv-table--keep-case reg-caps' },
						h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Capability'), h('th', { scope: 'col' }, 'Risk'), h('th', { scope: 'col' }, 'What it allows'))),
						h(
							'tbody',
							null,
							byRisk(caps).map((name) => {
								const known = capability(name)
								return h(
									'tr',
									null,
									h('th', { scope: 'row', class: 'hv-mono' }, name),
									h('td', null, known ? riskBadge(known.risk) : badge('unknown')),
									h('td', null, known?.description ?? h('span', { class: 'hv-muted' }, 'Not in the plugin SDK reference.')),
								)
							}),
						),
					),
				),
		h('p', { class: 'hv-sub' }, 'Risk levels are HappyView’s. ', h('a', { href: `${docs.sdk}#capabilities` }, 'About capabilities'), '.'),
	)
}

function lexicons(manifest: Manifest) {
	if (manifest.lexicons.length === 0) return null
	return section(
		'Lexicons it installs',
		h(
			'ul',
			{ class: 'reg-list', role: 'list' },
			manifest.lexicons.map((lexicon) =>
				h(
					'li',
					null,
					h(
						'details',
						{ class: 'reg-details' },
						h('summary', null, mono(lexicon.id), manifest.record_scripts.includes(lexicon.id) && [' ', badge('record script', 'accent')]),
						h('pre', { class: 'reg-code' }, h('code', null, JSON.stringify(lexicon, null, 2))),
					),
				),
			),
		),
	)
}

function permissions(featured: VersionView, manifest: Manifest) {
	const caps = manifest.capabilities.length > 0 ? manifest.capabilities : (featured.artifact?.capabilities ?? [])
	const shipped = new Set(manifest.lexicons.map((l) => l.id))
	const scripts = manifest.record_scripts.filter((c) => !shipped.has(c))
	const security = featured.artifact?.sections.security
	return [
		h('p', { class: 'hv-sub reg-from' }, 'From the manifest of ', mono(featured.version), '.'),
		capabilities(caps),
		hosts(manifest, caps),
		section(
			'Secrets',
			manifest.required_secrets.length === 0
				? h('p', null, 'None to configure.')
				: h(
						'ul',
						{ class: 'reg-list', role: 'list' },
						manifest.required_secrets.map((s) =>
							h('li', { class: 'reg-secret' }, h('span', { class: 'reg-secret-name' }, s.name), mono(s.key), s.description && h('span', { class: 'hv-sub' }, s.description)),
						),
					),
		),
		lexicons(manifest),
		scripts.length > 0 && section('Record scripts', h('p', null, 'It runs its own script on records in these collections before yours.'), h('ul', { class: 'reg-list', role: 'list' }, scripts.map((c) => h('li', null, mono(c))))),
		manifest.dependencies.length > 0 &&
			section('Depends on', h('ul', { class: 'reg-list', role: 'list' }, manifest.dependencies.map((d) => h('li', null, mono(d.id), ' ', h('span', { class: 'hv-muted' }, d.version || '*'))))),
		security && section('Security', prose(renderMarkdown(security, 2))),
	]
}

/** An older version the dashboard could pin: not the default channel's, and nothing saying it can't install. */
const pinnable = (project: ProjectView, v: VersionView, featured: VersionView | undefined) =>
	installable(project) &&
	v.version !== featured?.version &&
	v.availability === 'available' &&
	v.lifecycle.installable !== false &&
	v.lifecycle.state !== 'retired' &&
	v.lifecycle.state !== 'unavailable'

export function versions(project: ProjectView, list: VersionView[], featured: VersionView | undefined, pin = true) {
	if (list.length === 0) return [h('p', null, 'No versions are indexed yet.')]
	const byVersion = new Map<string, string[]>()
	for (const [channel, ref] of channels(project)) byVersion.set(ref.version, [...(byVersion.get(ref.version) ?? []), channel])
	const sorted = [...list].sort((a, b) => compareVersions(a.version, b.version))
	return [
		h(
			'ol',
			{ class: 'hv-rows reg-versions', role: 'list' },
			sorted.map((v) =>
				h(
					'li',
					{ class: 'hv-row', id: `v-${v.version}` },
					h(
						'div',
						{ class: 'hv-row-main reg-version' },
						h(
							'div',
							{ class: 'reg-version-head' },
							h('h2', { class: 'hv-row-title hv-mono' }, v.version),
							h(
								'span',
								{ class: 'hv-card-badges' },
								(byVersion.get(v.version) ?? []).map((c) => badge(c, 'accent')),
								v.lifecycle.state !== 'active' && badge(stateLabel(v.lifecycle.state).toLowerCase(), stateTone(v.lifecycle.state)),
								v.availability !== 'available' && badge(availabilityLabel(v.availability).toLowerCase(), availabilityTone(v.availability)),
								v.suspect && badge('changed after publishing', 'warning'),
							),
							v.indexedAt && h('time', { class: 'hv-sub reg-version-date', datetime: v.indexedAt }, date(v.indexedAt)),
							pin && pinnable(project, v, featured) && installVersionButton({ did: project.did, name: project.name, version: v.version }),
						),
						v.lifecycle.reason && h('p', { class: 'hv-sub' }, v.lifecycle.reason),
						v.changelog
							? h('details', { class: 'reg-details' }, h('summary', null, v.changelog.title || 'Changelog'), prose(renderMarkdown(v.changelog.markdown, 2)))
							: null,
					),
				),
			),
		),
	]
}

export function plugin() {
	const root = document.querySelector<HTMLElement>('[data-screen=plugin]')
	if (!root) return
	const state = root.querySelector<HTMLElement>('[data-slot=state]')!
	const part = root.querySelector<HTMLElement>('[data-part=plugin]')!
	const panel = (key: string) => root.querySelector<HTMLElement>(`[data-panel=${key}]`)!
	const controller = new AbortController()
	const { signal } = controller

	const show = (...children: Child[]) => {
		part.hidden = true
		state.hidden = false
		fill(state, ...children)
	}

	const target = parsePluginPath(location.pathname)
	if (!target) {
		show(notFound())
		return
	}

	const load = async () => {
		try {
			const early = target.actor.startsWith('did:') ? registry.listVersions(target.actor, target.name, signal) : undefined
			early?.catch(() => {})
			const project = await registry.getProject(target.actor, target.name, signal)
			if (project.type === 'template') {
				location.replace(templatePath(project) + location.hash)
				return
			}
			if (target.actor !== project.did) history.replaceState(history.state, '', pluginPath(project) + location.hash)
			setMeta(project)
			const list = await (early ?? registry.listVersions(project.did, project.name, signal))
			const featured = featuredVersion(project, list)

			fill(root.querySelector<HTMLElement>('[data-slot=header]')!, header(project))
			fill(root.querySelector<HTMLElement>('[data-slot=notice]')!, notice(project))
			fill(root.querySelector<HTMLElement>('[data-slot=facts]')!, facts(project, featured, undefined))
			fill(panel('overview'), ...overview(project, featured))
			fill(panel('versions'), ...versions(project, list, featured))
			fill(panel('permissions'), featured ? loadingState('Reading the manifest') : h('p', null, 'No versions are indexed yet.'))
			state.hidden = true
			part.hidden = false

			if (location.hash.startsWith('#v-')) {
				root.querySelector<HTMLButtonElement>('#plugin-tab-versions')?.click()
				document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()
			}

			if (!featured) return
			try {
				const manifest = await registry.getManifest(project.did, project.name, featured.version, signal)
				fill(root.querySelector<HTMLElement>('[data-slot=facts]')!, facts(project, featured, manifest))
				fill(panel('permissions'), ...permissions(featured, manifest))
			} catch (err) {
				if (signal.aborted) return
				fill(panel('permissions'), errorState(err, () => void load(), 'Couldn’t read the manifest'))
			}
		} catch (err) {
			if (signal.aborted) return
			if (err instanceof RegistryError && (err.status === 400 || err.status === 404)) show(notFound())
			else show(errorState(err, () => {
				show(loadingState('Reading the registry'))
				void load()
			}))
		}
	}
	void load()

	return () => controller.abort()
}
