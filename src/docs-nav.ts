// The docs sidebar (src/layouts/Docs.astro), in reading order. Every page in
// src/pages/docs/ is listed here.
import { docs } from './site'

export interface DocsNavItem {
	path: string
	label: string
}

export interface DocsNavGroup {
	label: string
	items: DocsNavItem[]
}

export const DOCS_NAV: DocsNavGroup[] = [
	{ label: 'Registry', items: [{ path: docs.index, label: 'Overview' }] },
	{
		label: 'Plugins',
		items: [
			{ path: docs.plugins, label: 'Installing plugins' },
			{ path: docs.writingPlugins, label: 'Writing a plugin' },
			{ path: docs.sdk, label: 'Plugin SDK' },
			{ path: docs.publishingPlugins, label: 'Publishing a plugin' },
		],
	},
	{
		label: 'Templates',
		items: [
			{ path: docs.templates, label: 'Installing templates' },
			{ path: docs.writingTemplates, label: 'Writing a template' },
			{ path: docs.publishingTemplates, label: 'Publishing a template' },
		],
	},
]

/** The group a docs page is in, for its crumbs. */
export function docsGroup(path: string): DocsNavGroup | undefined {
	return DOCS_NAV.find((group) => group.items.some((item) => item.path === path))
}
