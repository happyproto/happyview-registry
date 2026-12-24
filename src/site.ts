// Links every page's header and footer share. The registry lives beside
// happyview.dev, so its links to the docs and blog go there.
import type { SiteLink } from '@happyview/design-system/astro/SiteHeader.astro'
import type { FooterColumn } from '@happyview/design-system/astro/SiteFooter.astro'

// happyview.dev's key, so the theme chosen there holds here.
export const THEME_KEY = 'starlight-theme'

export const HAPPYVIEW = 'https://happyview.dev'

export const repo = {
	happyview: 'https://github.com/gamesgamesgamesgamesgames/happyview',
}

export const docs = {
	plugins: `${HAPPYVIEW}/docs/guides/plugins/`,
	developing: `${HAPPYVIEW}/docs/guides/developing-plugins/`,
	sdk: `${HAPPYVIEW}/docs/reference/plugin-sdk/`,
}

export const nav = [
	{ key: 'plugins', label: 'Plugins', href: '/' },
	{ key: 'docs', label: 'Docs', href: `${HAPPYVIEW}/docs/` },
	{ key: 'blog', label: 'Blog', href: `${HAPPYVIEW}/blog/` },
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
			label: 'Community',
			links: [
				{ label: 'Community', href: `${HAPPYVIEW}/docs/contributing/community/` },
				{ label: 'GitHub', href: repo.happyview },
			],
		},
	] satisfies FooterColumn[],
}
