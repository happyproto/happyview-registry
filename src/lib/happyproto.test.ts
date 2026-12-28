import { describe, expect, test } from 'bun:test'
import { projectSlug, readInstances } from './happyproto'

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
const cookie = (value: unknown, version = 'v1') => `hp_signed_in=1; hp_instances=${version}:${encode(value)}; other=x`

describe('projectSlug', () => {
	test.each([
		['https://dashboard.happyproto.at/projects/my-app/plugins', 'my-app'],
		['https://dashboard.happyproto.at:443/projects/a1/plugins', 'a1'],
	])('%s', (href, slug) => {
		expect(projectSlug(href)).toBe(slug)
	})

	test.each([
		'http://dashboard.happyproto.at/projects/my-app/plugins',
		'https://evil.example/projects/my-app/plugins',
		'https://registry.happyproto.at/projects/my-app/plugins',
		'https://dashboard.happyproto.at.evil.example/projects/my-app/plugins',
		'https://user@dashboard.happyproto.at/projects/my-app/plugins',
		'https://dashboard.happyproto.at/projects/my-app/plugins?x=1',
		'https://dashboard.happyproto.at/projects/my-app/plugins#x',
		'https://dashboard.happyproto.at/projects/my-app/lexicons',
		'https://dashboard.happyproto.at/projects/My_App/plugins',
		'https://dashboard.happyproto.at/projects/a/b/plugins',
		'javascript:alert(1)',
		'not a url',
	])('refuses %s', (href) => {
		expect(projectSlug(href)).toBeUndefined()
	})
})

describe('readInstances', () => {
	const good = { name: 'my-app', pluginsUrl: 'https://dashboard.happyproto.at/projects/my-app/plugins' }

	test('reads the projects', () => {
		expect(readInstances(cookie([good, { name: 'Ünïcode', pluginsUrl: 'https://dashboard.happyproto.at/projects/b/plugins' }]))).toEqual([
			good,
			{ name: 'Ünïcode', pluginsUrl: 'https://dashboard.happyproto.at/projects/b/plugins' },
		])
	})

	test('keeps names as text', () => {
		const name = '<img src=x onerror=alert(1)>'
		expect(readInstances(cookie([{ ...good, name }]))[0]?.name).toBe(name)
	})

	test('drops bad entries and keeps the rest', () => {
		expect(
			readInstances(
				cookie([
					null,
					'x',
					{ name: 1, pluginsUrl: good.pluginsUrl },
					{ name: '', pluginsUrl: good.pluginsUrl },
					{ name: 'a\u0000b', pluginsUrl: good.pluginsUrl },
					{ name: 'x'.repeat(101), pluginsUrl: good.pluginsUrl },
					{ name: 'evil', pluginsUrl: 'https://evil.example/projects/x/plugins' },
					good,
					good,
				]),
			),
		).toEqual([good])
	})

	test('reads at most 20', () => {
		const many = Array.from({ length: 30 }, (_, i) => ({ name: `p${i}`, pluginsUrl: `https://dashboard.happyproto.at/projects/p${i}/plugins` }))
		expect(readInstances(cookie(many))).toHaveLength(20)
	})

	test.each([
		['no cookie', 'hp_signed_in=1'],
		['another version', cookie([good], 'v2')],
		['not base64', 'hp_instances=v1:!!!'],
		['not JSON', `hp_instances=v1:${Buffer.from('{').toString('base64url')}`],
		['not a list', cookie(good)],
		['a lookalike name', `xhp_instances=v1:${encode([good])}`],
	])('none for %s', (_, value) => {
		expect(readInstances(value)).toEqual([])
	})
})
