import { openDialog } from '@happyview/design-system/behaviors'
import { h } from '../lib/dom'
import { installUrl, loadDashboard, parseDashboard, saveDashboard, type Dashboard } from '../lib/instance'

export interface Target {
	did: string
	name: string
	/** An older version, pinned; none follows the default channel. */
	version?: string
}

let dashboard: Dashboard | undefined
let pending: Target | undefined

const dialog = () => document.getElementById('dashboard-dialog') as HTMLDialogElement | null

function hostOf(d: Dashboard) {
	return new URL(d.address).host
}

const readTarget = (el: HTMLElement): Target => ({ did: el.dataset.did!, name: el.dataset.name!, version: el.dataset.version })

function control(target: Target, className: string, label: string) {
	const body = h('span', { class: 'hv-button-body' }, h('span', null, label))
	const attrs = { class: className, 'data-install': '', 'data-did': target.did, 'data-name': target.name, 'data-version': target.version }
	return dashboard
		? h('a', { ...attrs, href: installUrl(dashboard, target.did, target.name, target.version), target: '_blank', rel: 'noopener' }, body)
		: h('button', { ...attrs, type: 'button' }, body)
}

/** Points every Install button and its note at the saved dashboard. */
export function syncInstall(root: ParentNode = document) {
	for (const old of root.querySelectorAll<HTMLElement>('[data-install]')) {
		const next = control(readTarget(old), old.className, old.textContent ?? 'Install')
		const focused = document.activeElement === old
		old.replaceWith(next)
		if (focused) next.focus()
	}
	for (const note of root.querySelectorAll<HTMLElement>('[data-install-note]')) {
		note.replaceChildren(
			...(dashboard
				? [
						'On ',
						h('span', { class: 'hv-mono' }, hostOf(dashboard)),
						' · ',
						h('button', { type: 'button', class: 'reg-link-button', 'data-dashboard-change': '' }, 'Change'),
					]
				: []),
		)
	}
}

/** An Install button for a plugin, with a line naming where it goes. */
export function installButton(target: Target) {
	const box = h('div', { class: 'reg-install' }, control(target, 'hv-button hv-button--primary hv-button--lg', 'Install'), h('p', { class: 'hv-sub reg-install-note', 'data-install-note': '' }))
	syncInstall(box)
	return box
}

/** A smaller Install for one older version, which the dashboard pins. */
export const installVersionButton = (target: Target & { version: string }) => control(target, 'hv-button hv-button--secondary hv-button--sm', 'Install this version')

function ask(target: Target | undefined, opener: Element | null) {
	const d = dialog()
	if (!d) return
	pending = target
	const input = d.querySelector<HTMLInputElement>('#dashboard-address')!
	input.value = dashboard?.address ?? ''
	setError(undefined)
	d.querySelector<HTMLElement>('[data-dashboard-forget]')!.hidden = !dashboard
	d.querySelector<HTMLElement>('[data-dashboard-save] .hv-button-body > span')!.textContent = target ? 'Save and install' : 'Save'
	openDialog(d, opener)
	input.focus()
}

function setError(message: string | undefined) {
	const d = dialog()
	if (!d) return
	const error = d.querySelector<HTMLElement>('#dashboard-error')!
	const input = d.querySelector<HTMLInputElement>('#dashboard-address')!
	error.hidden = !message
	error.textContent = message ?? ''
	if (message) {
		input.setAttribute('aria-invalid', 'true')
		input.setAttribute('aria-describedby', `${input.getAttribute('aria-describedby') ?? ''} dashboard-error`.trim())
	} else {
		input.removeAttribute('aria-invalid')
		input.setAttribute('aria-describedby', (input.getAttribute('aria-describedby') ?? '').replace(/\s*dashboard-error/, ''))
	}
}

/** Binds the dashboard dialog and every Install button, once for the visit. */
export function dashboardDialog() {
	if ((window as { __registryInstall?: true }).__registryInstall) return
	;(window as { __registryInstall?: true }).__registryInstall = true
	dashboard = loadDashboard()

	document.addEventListener('click', (event) => {
		const el = event.target instanceof Element ? event.target : null
		const install = el?.closest<HTMLButtonElement>('button[data-install]')
		if (install) {
			ask(readTarget(install), install)
			return
		}
		const change = el?.closest('[data-dashboard-change]')
		if (change) {
			event.preventDefault()
			ask(undefined, change)
		}
	})

	document.addEventListener('submit', (event) => {
		if (!(event.target instanceof HTMLFormElement) || event.target.id !== 'dashboard-form') return
		event.preventDefault()
		const d = dialog()!
		const parsed = parseDashboard(d.querySelector<HTMLInputElement>('#dashboard-address')!.value)
		if (!parsed) {
			setError('Enter an http or https address, such as https://appview.example.com.')
			return
		}
		dashboard = parsed
		saveDashboard(parsed)
		syncInstall()
		d.close('confirm')
		if (pending) window.open(installUrl(parsed, pending.did, pending.name, pending.version), '_blank', 'noopener')
		pending = undefined
	})

	document.addEventListener('click', (event) => {
		if (!(event.target instanceof Element) || !event.target.closest('[data-dashboard-forget]')) return
		dashboard = undefined
		saveDashboard(undefined)
		syncInstall()
		dialog()?.close('forget')
	})

	document.addEventListener('astro:page-load', () => syncInstall())
}
