import { describe, expect, it } from 'vitest';
import type { KnowledgeGraph } from '../src/knowledge/types';
import { renderConcept } from '../src/output/markdown';
import * as edit from '../src/review/draft';
import { DraftStore, type Files } from '../src/storage/drafts';

function graph(): KnowledgeGraph {
	const concept = (id: string) => ({
		id,
		name: id.toUpperCase(),
		reviewStatus: 'unreviewed' as const,
		statements: [
			{ text: 'First point.', origin: 'document' as const, evidence: [{ page: 2, quote: 'First', quoteFound: true }] },
			{ text: 'Second point.', origin: 'inferred' as const, evidence: [], conflicting: true },
		],
	});
	return {
		version: 1,
		source: { path: 'a.pdf', title: 'a', pageCount: 2 },
		analyser: 'test-model',
		concepts: [concept('a'), concept('b')],
		relationships: [{ id: 'r1', from: 'a', to: 'b', label: 'causes', origin: 'inferred', evidence: [], reviewStatus: 'unreviewed' }],
	};
}

function fakeFiles(): Files {
	const data = new Map<string, string>();
	return {
		exists: (p) => Promise.resolve(data.has(p)),
		read: (p) => Promise.resolve(data.get(p) ?? ''),
		write: (p, v) => Promise.resolve(void data.set(p, v)),
		mkdir: (p) => Promise.resolve(void data.set(p, '')),
		list: (folder) => Promise.resolve({ files: [...data.keys()].filter((k) => k.startsWith(`${folder}/`)) }),
		remove: (p) => Promise.resolve(void data.delete(p)),
	};
}

describe('review edits', () => {
	it('records edits and removes the verified mark', () => {
		const statement = graph().concepts[0]!.statements[0]!;
		statement.verified = true;
		edit.editStatement(statement, statement.text);
		expect(statement.verified).toBe(true);
		edit.editStatement(statement, 'New wording.');
		expect(statement).toMatchObject({ edited: true, verified: false });
	});

	it('deletes a concept together with its relationships', () => {
		const g = graph();
		edit.deleteConcept(g, 'a');
		expect(g.concepts.map((c) => c.id)).toEqual(['b']);
		expect(g.relationships).toEqual([]);
	});

	it('keeps only approved items and leaves the draft alone', () => {
		const g = graph();
		edit.setStatus(g.concepts[0]!, 'approved');
		edit.setStatus(g.relationships[0]!, 'approved');
		const final = edit.finalise(g);
		expect(final.concepts.map((c) => c.reviewStatus)).toEqual(['approved', 'rejected']);
		expect(final.relationships[0]?.reviewStatus).toBe('rejected');
		expect(g.concepts[1]?.reviewStatus).toBe('unreviewed');
	});

	it('does not override a rejection when approving the rest', () => {
		const g = graph();
		edit.setStatus(g.concepts[1]!, 'rejected');
		edit.approveRemaining(g);
		expect(g.concepts.map((c) => c.reviewStatus)).toEqual(['approved', 'rejected']);
	});

	it('writes explanations as bullet points with their source', () => {
		const g = graph();
		const note = renderConcept(g.concepts[0]!, g, { concept: (id) => id, page: (n) => `p${n}` });
		expect(note).toContain('- First point. *(from the document)*\n  > “First” (p2)');
		expect(note).toContain('- Second point. *(inferred)* **Conflicting claim.**');
	});
});

describe('saved reviews', () => {
	it('survive being loaded by a new store, and can be deleted', async () => {
		const files = fakeFiles();
		const draft = await new DraftStore(files, 'd').create(graph());
		draft.graph.concepts[0]!.name = 'Renamed';
		await new DraftStore(files, 'd').save(draft);
		const store = new DraftStore(files, 'd');
		expect((await store.list())[0]?.graph.concepts[0]?.name).toBe('Renamed');
		await store.delete(draft.id);
		expect(await store.load(draft.id)).toBeNull();
	});
});
