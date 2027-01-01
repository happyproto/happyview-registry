// Links every page's header and footer share. HappyView's docs and blog are
// on happyview.dev, so those links go there.
import type { SiteLink } from '@happyview/design-system/astro/SiteHeader.astro'
import type { FooterColumn } from '@happyview/design-system/astro/SiteFooter.astro'

export const HAPPYVIEW = 'https://happyview.dev'

export const repo = {
	happyview: 'https://github.com/gamesgamesgamesgamesgames/happyview',
}

export const docs = {
	plugins: `${HAPPYVIEW}/docs/guides/plugins/`,
	developing: `${HAPPYVIEW}/docs/guides/developing-plugins/`,
	sdk: `${HAPPYVIEW}/docs/reference/plugin-sdk/`,
	templates: `${HAPPYVIEW}/docs/reference/admin/templates/`,
}

export const nav = [
	{ key: 'plugins', label: 'Plugins', href: '/' },
	{ key: 'templates', label: 'Templates', href: '/templates/' },
	{ key: 'docs', label: 'HappyView docs', href: `${HAPPYVIEW}/docs/` },
	{ key: 'blog', label: 'HappyView blog', href: `${HAPPYVIEW}/blog/` },
	{ key: 'github', label: 'GitHub', href: repo.happyview },
] as const satisfies readonly SiteLink[]

export const footer = {
	copyright: '© HappyProto',
	columns: [
		{
			label: 'HappyView',
			links: [
				{ label: 'Website', href: HAPPYVIEW },
				{ label: 'Docs', href: `${HAPPYVIEW}/docs/` },
				{ label: 'Changelog', href: `${HAPPYVIEW}/docs/changelog/` },
				{ label: 'Blog', href: `${HAPPYVIEW}/blog/` },
			],
		},
		{
			label: 'Plugins',
			links: [
				{ label: 'Installing plugins', href: docs.plugins },
				{ label: 'Writing a plugin', href: docs.developing },
				{ label: 'Plugin SDK', href: docs.sdk },
			],
		},
		{
			label: 'Templates',
			links: [{ label: 'Installing templates', href: docs.templates }],
		},
		{
			label: 'Community',
			links: [
				{ label: 'Community', href: `${HAPPYVIEW}/docs/contributing/community/` },
				{ label: 'GitHub', href: repo.happyview },
			],
		},
	] satisfies FooterColumn[],
}
