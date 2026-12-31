import { badge, fill, h, prose, type Child } from '../lib/dom'
import { renderMarkdown } from '../lib/markdown'
import { channels, featuredVersion, pluginPath, safeHttpUrl, stateLabel, stateTone } from '../lib/plugins'
import { artifactUrl, RegistryError, type ProjectView, type TemplateArtifact, type VersionView } from '../lib/registry'
import { groupScripts, kindLabel, parseTemplatePath, templatePath } from '../lib/templates'
import { docs } from '../site'
import { fact, mono, notice, section, versions } from './plugin'
import { registry } from './registry'
import { errorState, loadingState } from './states'

const list = (items: Child[]) => h('ul', { class: 'reg-list', role: 'list' }, items.map((item) => h('li', null, item)))

function setMeta(project: ProjectView) {
	const name = project.publication.name
	document.title = `${name} · HappyView templates`
	const description = project.publication.description ?? `The ${project.name} template for HappyView.`
	document.querySelector('meta[name=description]')?.setAttribute('content', description)
	document.querySelector('meta[property="og:title"]')?.setAttribute('content', document.title)
	document.querySelector('meta[property="og:description"]')?.setAttribute('content', description)
}

function downloadable(project: ProjectView, featured: VersionView | undefined) {
	const { state, installable } = project.lifecycle
	return featured?.availability === 'available' && installable !== false && state !== 'retired' && state !== 'unavailable'
}

const packageName = (v: VersionView) => `${v.name}-${v.version}.tar.gz`

function header(project: ProjectView, featured: VersionView | undefined) {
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
				h('li', null, h('a', { href: '/templates/' }, 'templates')),
				h('li', null, h('a', { href: `/templates/?q=${encodeURIComponent(project.handle ?? '')}`, class: 'hv-mono' }, publisher)),
				h('li', null, h('span', { 'aria-current': 'page', class: 'hv-mono' }, project.name)),
			),
		),
		h(
			'div',
			{ class: 'hv-page-intro-head' },
			h('h1', { class: 'hv-page-intro-title' }, project.publication.name),
			featured &&
				downloadable(project, featured) &&
				h(
					'div',
					{ class: 'hv-page-intro-actions' },
					h(
						'a',
						{ class: 'hv-button hv-button--secondary', href: artifactUrl(featured, 'package'), download: packageName(featured) },
						h('span', { class: 'hv-button-body' }, h('span', null, 'Download')),
					),
				),
		),
		project.publication.description && h('p', { class: 'hv-page-intro-lede' }, project.publication.description),
	)
}

function facts(project: ProjectView, featured: VersionView | undefined) {
	const template = featured?.template
	const channelList = channels(project)
	return h(
		'dl',
		{ class: 'hv-facts hv-facts--two reg-facts' },
		fact('Name', mono(project.name)),
		project.kind && fact('Kind', h('a', { href: `/templates/?type=${encodeURIComponent(project.kind)}` }, kindLabel(project.kind))),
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
		template?.happyview && fact('HappyView', mono(template.happyview)),
		template?.license && fact('License', template.license),
		fact('Publisher', h('span', { class: 'reg-publisher' }, project.handle && h('span', null, project.handle), mono(project.did)), true),
		project.authors.length > 0 &&
			fact(
				project.authors.length === 1 ? 'Author' : 'Authors',
				h('ul', { class: 'reg-inline', role: 'list' }, project.authors.map((a) => h('li', null, safeHttpUrl(a.url) ? h('a', { href: safeHttpUrl(a.url), rel: 'nofollow ugc' }, a.name) : a.name))),
			),
		project.keywords.length > 0 &&
			fact('Keywords', h('ul', { class: 'reg-inline', role: 'list' }, project.keywords.map((k) => h('li', null, h('a', { href: `/templates/?q=${encodeURIComponent(k)}` }, k))))),
	)
}

function screenshots(featured: VersionView, template: TemplateArtifact) {
	if (template.screenshots.length === 0) return null
	return h(
		'ul',
		{ class: 'reg-shots', role: 'list' },
		template.screenshots.map((shot, index) =>
			h(
				'li',
				null,
				h('img', {
					src: artifactUrl(featured, 'screenshot', index),
					width: shot.width,
					height: shot.height,
					alt: shot.alt ?? '',
					loading: 'lazy',
					decoding: 'async',
				}),
			),
		),
	)
}

function installing(featured: VersionView) {
	return section(
		'Installing',
		h('p', null, 'Download the package, then add it to a project on disk:'),
		h('pre', { class: 'reg-code' }, h('code', null, `hpy hv template add ${packageName(featured)}`)),
		h('p', null, h('a', { href: docs.templates }, 'About installing templates')),
	)
}

function overview(project: ProjectView, featured: VersionView | undefined) {
	const template = featured?.template
	const body: Child[] = []
	if (featured && template) body.push(screenshots(featured, template))
	if (template?.sections.description) body.push(prose(renderMarkdown(template.sections.description, 1)))
	else body.push(h('p', { class: 'hv-muted' }, 'The publisher hasn’t written more than the summary above.'))
	if (template?.sections.installation) body.push(section('Installation', prose(renderMarkdown(template.sections.installation, 2))))
	else if (featured && downloadable(project, featured)) body.push(installing(featured))
	return body
}

function contents(featured: VersionView, template: TemplateArtifact) {
	const scripts = groupScripts(template.scripts)
	const security = template.sections.security
	return [
		h('p', { class: 'hv-sub reg-from' }, 'From the package of ', mono(featured.version), '.'),
		scripts.queries.length + scripts.procedures.length > 0 &&
			section(
				'XRPCs it serves',
				scripts.queries.length > 0 && [h('h3', null, 'Queries'), list(scripts.queries.map(mono))],
				scripts.procedures.length > 0 && [h('h3', null, 'Procedures'), list(scripts.procedures.map(mono))],
			),
		scripts.other.length > 0 && section('Other scripts', list(scripts.other.map(mono))),
		template.networkLexicons.length > 0 &&
			section('Network lexicons', h('p', null, 'HappyView fetches these from their authorities and indexes their records.'), list(template.networkLexicons.map(mono))),
		template.lexicons.length > 0 && section('Lexicons it adds', list(template.lexicons.map(mono))),
		section(
			'Plugins it needs',
			template.requires.length === 0
				? h('p', null, 'None.')
				: list(template.requires.map((r) => [h('a', { href: pluginPath(r), class: 'hv-mono' }, r.name), ' ', h('span', { class: 'hv-muted hv-mono' }, r.version)])),
		),
		section(
			'Variables',
			template.variables.length === 0
				? h('p', null, 'None to set.')
				: h(
						'ul',
						{ class: 'reg-list', role: 'list' },
						template.variables.map((v) =>
							h(
								'li',
								{ class: 'reg-secret' },
								h('span', null, h('span', { class: 'reg-secret-name hv-mono' }, v.name), v.required && [' ', badge('required', 'accent')]),
								v.description && h('span', { class: 'hv-sub' }, v.description),
								v.default !== undefined && h('span', { class: 'hv-sub' }, 'Default ', mono(v.default)),
							),
						),
					),
		),
		template.clientScopes.length > 0 &&
			section('Client scopes', h('p', null, 'An API client whose users call its procedures should request these.'), list(template.clientScopes.map(mono))),
		security && section('Security', prose(renderMarkdown(security, 2))),
	]
}

function notFound() {
	return h(
		'div',
		{ class: 'hv-state hv-state--empty' },
		h('h1', { class: 'hv-state-title' }, 'No such template'),
		h('div', { class: 'hv-state-body' }, h('p', null, 'The registry has no template at this address. ', h('a', { href: '/templates/' }, 'See every template'), '.')),
	)
}

export function template() {
	const root = document.querySelector<HTMLElement>('[data-screen=template]')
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

	const target = parseTemplatePath(location.pathname)
	if (!target) {
		show(notFound())
		return
	}

	const load = async () => {
		try {
			const project = await registry.getProject(target.actor, target.name, signal)
			if (project.type !== 'template') {
				show(notFound())
				return
			}
			if (target.actor !== project.did) history.replaceState(history.state, '', templatePath(project) + location.hash)
			setMeta(project)
			const list = await registry.listVersions(project.did, project.name, signal)
			const featured = featuredVersion(project, list)

			fill(root.querySelector<HTMLElement>('[data-slot=header]')!, header(project, featured))
			fill(root.querySelector<HTMLElement>('[data-slot=notice]')!, notice(project))
			fill(root.querySelector<HTMLElement>('[data-slot=facts]')!, facts(project, featured))
			fill(panel('overview'), ...overview(project, featured))
			fill(panel('contents'), ...(featured?.template ? contents(featured, featured.template) : [h('p', null, 'No versions are indexed yet.')]))
			fill(panel('versions'), ...versions(project, list, featured, false))
			state.hidden = true
			part.hidden = false

			if (location.hash.startsWith('#v-')) {
				root.querySelector<HTMLButtonElement>('#template-tab-versions')?.click()
				document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()
			}
		} catch (err) {
			if (signal.aborted) return
			if (err instanceof RegistryError && (err.status === 400 || err.status === 404)) show(notFound())
			else
				show(
					errorState(err, () => {
						show(loadingState('Reading the registry'))
						void load()
					}),
				)
		}
	}
	void load()

	return () => controller.abort()
}
