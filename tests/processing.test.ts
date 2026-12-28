import { describe, expect, it } from 'vitest';
import { timeoutFor } from '../src/ai/gemini-provider';
import { fraction } from '../src/core/progress';
import { AIError, type AIProvider } from '../src/ai/provider';
import { analyseInParts, Cancelled, countSaved, merge, partRange, splitPages, type Merged } from '../src/core/processing';
import type { PageText } from '../src/pdf/extract';
import { similarTo } from '../src/review/draft';
import type { KnowledgeGraph } from '../src/knowledge/types';

const page = (n: number, length = 7_000): PageText => ({
	pageNumber: n,
	blocks: [{ type: 'paragraph', text: 'x'.repeat(length) }],
});
const result = (name: string, to?: string) => ({
	concepts: [{ id: 'a', name, statements: [{ text: `about ${name}` }] }],
	relationships: to ? [{ from: 'a', to, label: 'needs' }] : [],
});
const noWait = () => new Promise<void>((r) => setTimeout(r, 0));

/** Saves results by request, like the real provider, and can be told to fail. */
function fake(failures: (AIError | undefined)[] = []) {
	const store = new Map<string, unknown>();
	const sent: string[] = [];
	const key = (pages: PageText[], preamble = '') => `${pages[0]?.pageNumber}|${preamble}`;
	const provider: AIProvider = {
		name: 'fake',
		saved: (pages, preamble) => Promise.resolve(store.get(key(pages, preamble))),
		analyse(pages, preamble) {
			const k = key(pages, preamble);
			if (store.has(k)) return Promise.resolve(store.get(k));
			sent.push(k);
			const failure = failures.shift();
			if (failure) return Promise.reject(failure);
			const value = result(`Idea ${pages[0]?.pageNumber}`, sent.length > 1 ? 'Idea 1' : undefined);
			store.set(k, value);
			return Promise.resolve(value);
		},
	};
	return { provider, sent };
}

describe('splitting', () => {
	const pages = Array.from({ length: 30 }, (_, i) => page(i + 1, 2_000));

	it.each([6, 7, 8, 9, 10])('makes exactly %i parts that keep every page in order', (count) => {
		const parts = splitPages(pages, count);
		expect(parts).toHaveLength(count);
		expect(parts.flat().map((p) => p.pageNumber)).toEqual(pages.map((p) => p.pageNumber));
		expect(Math.max(...parts.map((p) => p.length)) - Math.min(...parts.map((p) => p.length))).toBeLessThanOrEqual(1);
	});

	it('never leaves a part empty, even with one very long page', () => {
		const uneven = [page(1, 50_000), ...[2, 3, 4, 5, 6, 7].map((n) => page(n, 10))];
		expect(splitPages(uneven, 6).every((p) => p.length > 0)).toBe(true);
	});

	it('offers 6 to 10 parts, or fewer for short PDFs', () => {
		expect(partRange(30)).toEqual({ min: 6, max: 10 });
		expect(partRange(8)).toEqual({ min: 6, max: 8 });
		expect(partRange(2)).toEqual({ min: 2, max: 2 });
	});

	it('refuses enormous documents', () => {
		expect(() => splitPages([page(1, 700_000)], 1)).toThrow('too long');
	});
});

describe('merging', () => {
	it('combines identical names and repeated claims, and links by name', () => {
		const found: Merged = { concepts: [], relationships: [] };
		merge(found, result('Cell'));
		merge(found, result('cell'));
		merge(found, result('Nucleus', 'Cell'));
		merge(found, result('Nucleus', 'Cell'));
		merge(found, result('Lost', 'Nowhere'));
		expect(found.concepts.map((c) => c.name)).toEqual(['Cell', 'Nucleus', 'Lost']);
		expect(found.concepts[0]?.statements).toHaveLength(1);
		expect(found.relationships).toEqual([{ from: 'c2', to: 'c1', label: 'needs' }]);
	});

	it('points out similar names without merging them', () => {
		const concepts = ['Cell membrane', 'Cell membranes', 'Gas'].map((name, i) => ({ id: `${i}`, name }));
		const graph = { concepts } as unknown as KnowledgeGraph;
		expect(similarTo(graph, graph.concepts[0]!).map((c) => c.name)).toEqual(['Cell membranes']);
		expect(similarTo(graph, graph.concepts[2]!)).toEqual([]);
	});
});

describe('recovery', () => {
	const parts = splitPages([1, 2, 3, 4, 5].map((n) => page(n)), 3);

	it('resumes without repeating finished parts', async () => {
		const { provider, sent } = fake([undefined, new AIError('bad key')]);
		await expect(analyseInParts(provider, parts, { wait: noWait })).rejects.toThrow('bad key');
		expect(await countSaved(provider, parts)).toBe(1);
		const found = await analyseInParts(provider, parts, { wait: noWait });
		expect(found.concepts).toHaveLength(3);
		expect(sent.filter((k) => k.startsWith(`${parts[0]![0]!.pageNumber}|`))).toHaveLength(1);
		expect(sent).toHaveLength(4);
		expect(await countSaved(provider, parts)).toBe(3);
	});

	it('retries a busy server a limited number of times', async () => {
		const busy = () => new AIError('busy', true);
		const once = fake([busy()]);
		await analyseInParts(once.provider, [parts[0]!], { wait: noWait });
		expect(once.sent).toHaveLength(2);
		const always = fake([busy(), busy(), busy(), busy()]);
		await expect(analyseInParts(always.provider, [parts[0]!], { wait: noWait })).rejects.toThrow('busy');
		expect(always.sent).toHaveLength(3);
	});

	it('stops at once when cancelled and starts no further parts', async () => {
		const controller = new AbortController();
		let sent = 0;
		const silent: AIProvider = {
			name: 's',
			analyse: () => {
				sent++;
				setTimeout(() => controller.abort(), 5);
				return new Promise(() => {});
			},
		};
		await expect(analyseInParts(silent, parts, { signal: controller.signal })).rejects.toThrow(Cancelled);
		expect(sent).toBe(1);
	});
});

describe('time limits and progress', () => {
	it('allows more time for bigger and deeper requests', () => {
		expect(timeoutFor(15_000, 'medium')).toBe(18 * 60_000);
		expect(timeoutFor(1_000, 'low')).toBeLessThan(timeoutFor(15_000, 'low'));
		expect(timeoutFor(15_000, 'medium')).toBeLessThan(timeoutFor(15_000, 'high'));
		expect(timeoutFor(500_000, 'high')).toBe(30 * 60_000);
	});

	it('moves forward but never claims to be finished early', () => {
		const at = (seconds: number) => fraction(1, 4, seconds, 60);
		expect(at(0)).toBe(0.25);
		expect(at(30)).toBeGreaterThan(at(10));
		expect(at(100_000)).toBeLessThan(0.5);
	});
});
