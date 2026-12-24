import { expect, test } from 'bun:test'
import { redirectLines, shellFor } from './shell'

test('plugin pages are served by the shell', () => {
	expect(shellFor('/plugins/did:plc:abc/happyview-groups/')).toBe('/plugins/view/')
	expect(shellFor('/plugins/happyproto.at/x?y=1')).toBe('/plugins/view/')
	expect(shellFor('/plugins/view/')).toBeUndefined()
	expect(shellFor('/plugins/a/b/c/')).toBeUndefined()
	expect(shellFor('/')).toBeUndefined()
})

test('the wisp rewrite comes before the 404', () => {
	expect(redirectLines()).toEqual(['/plugins/* /plugins/view/index.html 200', '/* /404.html 404'])
})
