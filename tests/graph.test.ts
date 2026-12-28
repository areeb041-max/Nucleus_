import { describe, expect, it } from 'vitest';
import { MockProvider } from '../src/ai/mock-provider';
import { GraphError, validateGraph } from '../src/knowledge/validate';
import { writeGraph, type Store } from '../src/output/write-graph';
import type { PageText } from '../src/pdf/extract';
import type { KnowledgeGraph } from '../src/knowledge/types';
import { finalise } from '../src/review/draft';

const pages: PageText[] = [
	{
		pageNumber: 1,
		blocks: [
			{ type: 'heading', text: 'Light' },
			{ type: 'paragraph', text: 'Plants capture light.' },
			{ type: 'heading', text: 'Sugar' },
			{ type: 'paragraph', text: 'Sugar stores [energy].' },
		],
	},
];
const source = { path: 'a.pdf', title: 'Doc', pageCount: 1 };

function applyReview(graph: KnowledgeGraph, concepts: Set<string>, links: Set<string>) {
	for (const c of graph.concepts) if (concepts.has(c.id)) c.reviewStatus = 'approved';
	for (const r of graph.relationships) if (links.has(r.id)) r.reviewStatus = 'approved';
	return finalise(graph);
}

async function sample() {
	const mock = new MockProvider();
	return validateGraph(await mock.analyse(pages), source, mock.name, pages);
}

function fakeStore() {
	const files = new Map<string, string>();
	const add = (path: string, content: string) => {
		if (files.has(path)) throw new Error(`would overwrite ${path}`);
		files.set(path, content);
		return Promise.resolve();
	};
	const store: Store = {
		exists: (path) => Promise.resolve(files.has(path)),
		createFolder: (path) => add(path, ''),
		create: add,
	};
	return { files, store };
}

describe('graph', () => {
	it('builds concepts with verified evidence, unreviewed', async () => {
		const graph = await sample();
		expect(graph.concepts.map((c) => c.name)).toEqual(['Light', 'Sugar']);
		expect(graph.concepts.every((c) => c.reviewStatus === 'unreviewed')).toBe(true);
		expect(graph.concepts[0]?.statements[0]?.evidence[0]?.quoteFound).toBe(true);
		expect(graph.relationships[0]?.origin).toBe('inferred');
	});

	it('flags invented quotes and drops broken relationships', () => {
		const graph = validateGraph(
			{
				concepts: [{ id: 'a', name: 'A', statements: [{ text: 't', origin: 'document', evidence: [{ page: 1, quote: 'never written' }] }] }],
				relationships: [{ from: 'a', to: 'missing', label: 'x', evidence: [] }],
			},
			source, 'test', pages,
		);
		expect(graph.concepts[0]?.statements[0]?.origin).toBe('inferred');
		expect(graph.concepts[0]?.statements[0]?.evidence[0]?.quoteFound).toBe(false);
		expect(graph.relationships).toEqual([]);
	});

	it.each([null, {}, { concepts: [], relationships: [] }, { concepts: [{ id: 'a' }], relationships: [] }])(
		'rejects malformed result %#',
		(raw) => {
			expect(() => validateGraph(raw, source, 'test', pages)).toThrow(GraphError);
		},
	);

	it('rejects a relationship whose concept was rejected', async () => {
		const reviewed = applyReview(await sample(), new Set(['c1']), new Set(['r1']));
		expect(reviewed.relationships[0]?.reviewStatus).toBe('rejected');
	});
});

describe('output', () => {
	const link = (page: number) => `[[a.pdf#page=${page}]]`;

	it('writes notes only for approved items and never overwrites', async () => {
		const { files, store } = fakeStore();
		const reviewed = applyReview(await sample(), new Set(['c2']), new Set());
		expect(await writeGraph(store, 'N', reviewed, link)).toMatchObject({ index: 'N/Doc/Index.md', map: 'N/Doc/Map.canvas' });
		expect(files.has('N/Doc/Concepts/Sugar.md')).toBe(true);
		expect(files.has('N/Doc/Concepts/Light.md')).toBe(false);
		expect(files.get('N/Doc/Concepts/Sugar.md')).toContain('Sugar stores \\[energy\\].');
		expect(await writeGraph(store, 'N', reviewed, link)).toMatchObject({ index: 'N/Doc 2/Index.md' });
	});

	it('links approved concepts to each other', async () => {
		const { files, store } = fakeStore();
		await writeGraph(store, 'N', applyReview(await sample(), new Set(['c1', 'c2']), new Set(['r1'])), link);
		expect(files.get('N/Doc/Concepts/Light.md')).toContain('[[N/Doc/Concepts/Sugar|Sugar]] *(inferred)*');
	});
});
