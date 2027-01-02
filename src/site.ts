// Links every page's header and footer share. HappyView's own docs and blog
// are on happyview.dev, so those links go there.
import type { SiteLink } from '@happyview/design-system/astro/SiteHeader.astro'
import type { FooterColumn } from '@happyview/design-system/astro/SiteFooter.astro'

export const HAPPYVIEW = 'https://happyview.dev'

export const repo = {
	happyview: 'https://github.com/gamesgamesgamesgamesgames/happyview',
	plugins: 'https://github.com/happyproto/plugins',
	templates: 'https://github.com/happyproto/templates',
	pluginStarter: 'https://github.com/happyproto/plugin-starter',
	templateStarter: 'https://github.com/happyproto/template-starter',
}

export const docs = {
	index: '/docs/',
	plugins: '/docs/plugins/installing/',
	writingPlugins: '/docs/plugins/writing/',
	sdk: '/docs/plugins/sdk/',
	publishingPlugins: '/docs/plugins/publishing/',
	templates: '/docs/templates/installing/',
	writingTemplates: '/docs/templates/writing/',
	publishingTemplates: '/docs/templates/publishing/',
}

export const happyviewDocs = {
	index: `${HAPPYVIEW}/docs/`,
	templates: `${HAPPYVIEW}/docs/reference/admin/templates/`,
	plugins: `${HAPPYVIEW}/docs/reference/admin/plugins/`,
	projectPlugins: `${HAPPYVIEW}/docs/getting-started/plugins-and-libraries/`,
	installation: `${HAPPYVIEW}/docs/getting-started/installation/`,
	configuration: `${HAPPYVIEW}/docs/reference/configuration/`,
	cli: `${HAPPYVIEW}/docs/reference/cli/`,
}

export type Section = 'home' | 'plugins' | 'templates' | 'docs'

export const nav = [
	{ key: 'home', label: 'Overview', href: '/' },
	{ key: 'plugins', label: 'Plugins', href: '/plugins/' },
	{ key: 'templates', label: 'Templates', href: '/templates/' },
	{ key: 'docs', label: 'Docs', href: docs.index },
] as const satisfies readonly SiteLink<Section>[]

export const footer = {
	copyright: '© HappyProto',
	columns: [
		{
			label: 'Registry',
			links: [
				{ label: 'Plugins', href: '/plugins/' },
				{ label: 'Templates', href: '/templates/' },
				{ label: 'Docs', href: docs.index },
			],
		},
		{
			label: 'Plugins',
			links: [
				{ label: 'Installing plugins', href: docs.plugins },
				{ label: 'Writing a plugin', href: docs.writingPlugins },
				{ label: 'Plugin SDK', href: docs.sdk },
				{ label: 'Publishing a plugin', href: docs.publishingPlugins },
			],
		},
		{
			label: 'Templates',
			links: [
				{ label: 'Installing templates', href: docs.templates },
				{ label: 'Writing a template', href: docs.writingTemplates },
				{ label: 'Publishing a template', href: docs.publishingTemplates },
			],
		},
		{
			label: 'HappyView',
			links: [
				{ label: 'Website', href: HAPPYVIEW },
				{ label: 'Docs', href: happyviewDocs.index },
				{ label: 'Changelog', href: `${HAPPYVIEW}/docs/changelog/` },
				{ label: 'Blog', href: `${HAPPYVIEW}/blog/` },
				{ label: 'Community', href: `${HAPPYVIEW}/docs/contributing/community/` },
				{ label: 'GitHub', href: repo.happyview },
			],
		},
	] satisfies FooterColumn[],
}
