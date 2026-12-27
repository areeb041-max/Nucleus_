import type { PageText } from './extract';

/** Stops text from a PDF being treated as Markdown, HTML, links or embeds. */
export function escapeMarkdown(text: string): string {
	return text
		.replace(/[\\`*_[\]<>|$~=%#]/g, '\\$&')
		.replace(/^([-+])/, '\\$1');
}

export function renderPreview(
	title: string,
	pages: PageText[],
	pageLink: (page: number) => string,
): string {
	const out = [
		`# ${escapeMarkdown(title)}`,
		'',
		'> Text extracted on this computer. Nothing was sent anywhere. Check reading order, headings and tables against the PDF.',
	];
	const empty = pages.filter((p) => p.blocks.length === 0).map((p) => p.pageNumber);
	if (empty.length) {
		out.push('', `> Pages with no readable text (possibly images): ${empty.join(', ')}`);
	}

	for (const page of pages) {
		out.push('', `## Page ${page.pageNumber}`, '', pageLink(page.pageNumber));
		let previous = '';
		for (const block of page.blocks) {
			const together =
				block.type === previous && (previous === 'list-item' || previous === 'table-row');
			if (!together) out.push('');
			if (block.type === 'heading') {
				out.push(`### ${escapeMarkdown(block.text)}`);
			} else if (block.type === 'list-item') {
				const bullet = block.text.startsWith('• ');
				out.push(
					bullet
						? `- ${escapeMarkdown(block.text.slice(2))}`
						: escapeMarkdown(block.text),
				);
			} else if (block.type === 'table-row') {
				// Cells stay as one line of text; a full table is not reconstructed.
				out.push(`${escapeMarkdown(block.text)}  `);
			} else {
				out.push(escapeMarkdown(block.text));
			}
			previous = block.type;
		}
	}
	return `${out.join('\n')}\n`;
}
