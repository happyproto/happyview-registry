export type Child = Node | string | number | false | null | undefined | Child[]
type Attrs = Record<string, string | number | boolean | undefined | null | EventListener>

/** An element, with attributes, `on*` listeners, and children. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs?: Attrs | null, ...children: Child[]): HTMLElementTagNameMap[K] {
	const el = document.createElement(tag)
	for (const [key, value] of Object.entries(attrs ?? {})) {
		if (value === undefined || value === null || value === false) continue
		if (typeof value === 'function') el.addEventListener(key.slice(2), value)
		else el.setAttribute(key, value === true ? '' : String(value))
	}
	append(el, children)
	return el
}

export function append(parent: Node, children: Child[]) {
	for (const child of children.flat(Infinity as 1) as Child[]) {
		if (child === false || child === null || child === undefined) continue
		parent.appendChild(typeof child === 'string' || typeof child === 'number' ? document.createTextNode(String(child)) : (child as Node))
	}
}

export function fill(parent: Element, ...children: Child[]) {
	parent.replaceChildren()
	append(parent, children)
}

export const badge = (text: string, tone: string = 'neutral') => h('span', { class: `hv-badge hv-badge--${tone}` }, text)

/** Rendered Markdown, with its links marked as the publisher's. */
export function prose(html: string, className = 'reg-prose') {
	const el = h('div', { class: className })
	el.innerHTML = html
	for (const a of el.querySelectorAll('a[href]')) a.setAttribute('rel', 'nofollow ugc')
	return el
}
