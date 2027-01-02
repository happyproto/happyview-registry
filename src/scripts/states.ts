import { h } from '../lib/dom'
import { RegistryError } from '../lib/registry'

export const loadingState = (label: string) =>
	h('div', { class: 'hv-state hv-state--loading', role: 'status' }, h('span', { class: 'hv-spinner', 'aria-hidden': 'true' }), h('p', null, label))

export function errorState(err: unknown, retry: () => void, title = "Couldn't read the registry") {
	const detail = err instanceof RegistryError ? err.message : 'The registry is unreachable.'
	return h(
		'div',
		{ class: 'hv-state hv-state--error', role: 'alert' },
		h('h2', { class: 'hv-state-title' }, title),
		h('div', { class: 'hv-state-body' }, h('p', null, detail)),
		h('div', { class: 'hv-state-action' }, h('button', { type: 'button', class: 'hv-button hv-button--secondary', onclick: retry }, h('span', { class: 'hv-button-body' }, h('span', null, 'Try again')))),
	)
}

export function notFound() {
	return h(
		'div',
		{ class: 'hv-state hv-state--empty' },
		h('h1', { class: 'hv-state-title' }, 'No such plugin'),
		h('div', { class: 'hv-state-body' }, h('p', null, 'The registry has no plugin at this address. ', h('a', { href: '/plugins/' }, 'See every plugin'), '.')),
	)
}
