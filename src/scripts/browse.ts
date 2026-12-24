import { listen, all } from '@happyview/design-system/behaviors'
import { badge, fill, h } from '../lib/dom'
import { defaultChannel, matches, pluginPath, stateLabel, stateTone, typeLabel } from '../lib/plugins'
import type { ProjectView } from '../lib/registry'
import { allProjects } from './registry'
import { errorState, loadingState } from './states'

interface Filters {
	q: string
	type: string
	retired: boolean
}

function readFilters(): Filters {
	const params = new URLSearchParams(location.search)
	return { q: params.get('q') ?? '', type: params.get('type') ?? '', retired: params.get('retired') === '1' }
}

function writeFilters(f: Filters) {
	const params = new URLSearchParams()
	if (f.q) params.set('q', f.q)
	if (f.type) params.set('type', f.type)
	if (f.retired) params.set('retired', '1')
	const search = params.toString()
	history.replaceState(history.state, '', search ? `?${search}` : location.pathname)
}

export const visible = (projects: ProjectView[], f: Filters) =>
	projects.filter((p) => (f.retired || p.lifecycle.state !== 'retired') && (!f.type || p.pluginType === f.type) && matches(p, f.q))

function card(project: ProjectView) {
	const channel = defaultChannel(project)
	const { state } = project.lifecycle
	return h(
		'li',
		{ class: 'hv-row hv-card reg-card' },
		h(
			'div',
			{ class: 'hv-row-main' },
			h('span', { class: 'hv-row-kicker' }, typeLabel(project.pluginType), project.handle && ` · ${project.handle}`),
			h('h2', { class: 'hv-row-title' }, h('a', { class: 'hv-row-link', href: pluginPath(project) }, project.publication.name)),
			h('span', { class: 'hv-mono reg-card-id' }, project.name),
			project.publication.description && h('p', { class: 'reg-card-blurb' }, project.publication.description),
			h(
				'div',
				{ class: 'hv-card-badges reg-card-badges' },
				state !== 'active' && badge(stateLabel(state).toLowerCase(), stateTone(state)),
				channel ? h('span', { class: 'hv-badge hv-badge--neutral hv-mono' }, `${channel[0]} ${channel[1].version}`) : badge('no release yet'),
			),
		),
	)
}

export function browse() {
	const root = document.querySelector<HTMLElement>('[data-screen=browse]')
	if (!root) return
	const list = root.querySelector<HTMLElement>('[data-slot=list]')!
	const count = root.querySelector<HTMLElement>('[data-slot=count]')!
	const search = root.querySelector<HTMLInputElement>('[data-filter=q]')!
	const types = root.querySelector<HTMLElement>('[data-filter=type]')!
	const retired = root.querySelector<HTMLButtonElement>('[data-filter=retired] [role=switch]')!

	const filters = readFilters()
	search.value = filters.q
	search.dispatchEvent(new Event('input', { bubbles: true }))
	for (const segment of types.querySelectorAll<HTMLButtonElement>('button'))
		segment.setAttribute('aria-pressed', String(segment.value === filters.type))
	retired.setAttribute('aria-checked', String(filters.retired))

	let projects: ProjectView[] | undefined
	let alive = true

	const draw = () => {
		if (!projects) return
		const shown = visible(projects, filters)
		count.textContent = `${shown.length} ${shown.length === 1 ? 'plugin' : 'plugins'}`
		if (shown.length === 0) {
			fill(
				list,
				h(
					'div',
					{ class: 'hv-state hv-state--empty' },
					h('h2', { class: 'hv-state-title' }, 'No plugins match'),
					h('div', { class: 'hv-state-body' }, h('p', null, 'Try fewer words, or another type.')),
				),
			)
			return
		}
		fill(list, h('ul', { class: 'reg-grid', role: 'list' }, shown.map(card)))
	}

	const load = () => {
		allProjects().then(
			(found) => {
				if (!alive) return
				projects = found
				draw()
			},
			(err: unknown) => {
				if (!alive) return
				count.textContent = ''
				fill(list, errorState(err, () => {
					fill(list, loadingState('Reading the registry'))
					load()
				}))
			},
		)
	}
	load()

	const update = () => {
		writeFilters(filters)
		draw()
	}

	return all(
		() => {
			alive = false
		},
		listen(search, {
			input() {
				filters.q = search.value
				update()
			},
		}),
		listen(types, {
			'hv-segment-change'(event) {
				filters.type = (event as CustomEvent<{ value: string }>).detail.value
				update()
			},
		}),
		listen(root, {
			'hv-switch-change'(event) {
				filters.retired = (event as CustomEvent<{ checked: boolean }>).detail.checked
				update()
			},
		}),
	)
}
