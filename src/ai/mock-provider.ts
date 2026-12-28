// SAMPLE DATA ONLY. No AI is involved: simple rules stand in for Gemini.
import type { PageText } from '../pdf/extract';
import type { AIProvider } from './provider';

const MAX_CONCEPTS = 30;

interface Section {
	name: string;
	page: number;
	quote: string;
}

function shorten(text: string, limit: number): string {
	if (text.length <= limit) return text;
	const cut = text.slice(0, limit);
	return cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : limit);
}

/** A heading with the first text under it becomes one section. */
function sections(pages: PageText[]): Section[] {
	const found: Section[] = [];
	let heading = '';
	for (const page of pages) {
		for (const block of page.blocks) {
			if (block.type === 'heading') {
				heading = block.text;
			} else if (heading) {
				found.push({ name: heading, page: page.pageNumber, quote: block.text });
				heading = '';
			}
		}
	}
	if (found.length) return found;
	// Without headings, use the opening of each page.
	return pages.flatMap((page) => {
		const first = page.blocks[0];
		return first
			? [{ name: shorten(first.text, 40), page: page.pageNumber, quote: first.text }]
			: [];
	});
}

export class MockProvider implements AIProvider {
	readonly name = 'mock';

	analyse(pages: PageText[]): Promise<unknown> {
		const byName = new Map<string, { id: string; name: string; statements: unknown[] }>();
		for (const section of sections(pages)) {
			const key = section.name.toLowerCase();
			let concept = byName.get(key);
			if (!concept) {
				if (byName.size >= MAX_CONCEPTS) continue;
				concept = { id: `c${byName.size + 1}`, name: section.name, statements: [] };
				byName.set(key, concept);
			}
			const quote = shorten(section.quote, 300);
			concept.statements.push({
				text: quote,
				origin: 'document',
				evidence: [{ page: section.page, quote }],
			});
		}
		const concepts = [...byName.values()];
		const relationships = concepts.slice(1).map((concept, index) => ({
			from: concepts[index]?.id,
			to: concept.id,
			label: 'comes before',
			origin: 'inferred',
			evidence: [],
		}));
		return Promise.resolve({ concepts, relationships });
	}
}
