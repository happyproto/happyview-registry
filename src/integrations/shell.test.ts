import { expect, test } from 'bun:test'
import { redirectLines, shellFor } from './shell'

test('plugin and template pages are served by their shells', () => {
	expect(shellFor('/plugins/did:plc:abc/happyview-groups/')).toBe('/plugins/view/')
	expect(shellFor('/plugins/happyproto.at/x?y=1')).toBe('/plugins/view/')
	expect(shellFor('/templates/happyproto.at/bookmarks/')).toBe('/templates/view/')
	expect(shellFor('/plugins/view/')).toBeUndefined()
	expect(shellFor('/plugins/view/index.html')).toBeUndefined()
	expect(shellFor('/templates/view/')).toBeUndefined()
	expect(shellFor('/plugins/a/b/c/')).toBeUndefined()
	expect(shellFor('/templates/')).toBeUndefined()
	expect(shellFor('/')).toBeUndefined()
})

test('the wisp rewrites come before the 404', () => {
	expect(redirectLines()).toEqual(['/plugins/* /plugins/view/index.html 200', '/templates/* /templates/view/index.html 200', '/* /404.html 404'])
})
