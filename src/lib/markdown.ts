// Publisher-written Markdown, rendered as untrusted input: micromark with raw
// HTML escaped to text and only safe link protocols kept. Headings move down
// `shift` levels to sit under the page's own.

import { micromark } from 'micromark'

export function renderMarkdown(markdown: string, shift = 2): string {
	const html = micromark(markdown, { allowDangerousHtml: false, allowDangerousProtocol: false })
	return html.replace(/<(\/?)h([1-6])>/g, (_, slash: string, level: string) => `<${slash}h${Math.min(6, Number(level) + shift)}>`)
}
