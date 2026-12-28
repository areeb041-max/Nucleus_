import { describe, expect, it } from 'vitest';
import { GeminiProvider, type HttpRequest, type HttpResponse } from '../src/ai/gemini-provider';
import { AIError } from '../src/ai/provider';
import { validateGraph } from '../src/knowledge/validate';
import type { PageText } from '../src/pdf/extract';

// Recorded-style replies: no network and no quota are used.
const pages: PageText[] = [
	{ pageNumber: 1, blocks: [{ type: 'paragraph', text: 'The cell’s nucleus stores DNA.' }] },
];
const answer = {
	concepts: [
		{ id: 'n', name: 'Nucleus', statements: [{ text: 'Stores DNA.', origin: 'document', evidence: [{ page: 1, quote: "The cell's nucleus stores DNA." }] }] },
		{ id: 'd', name: 'DNA', statements: [{ text: 'Invented.', origin: 'document', evidence: [{ page: 1, quote: 'DNA is blue.' }] }] },
	],
	relationships: [{ from: 'n', to: 'd', label: 'stores', origin: 'document', evidence: [{ page: 1, quote: 'nucleus stores DNA' }] }],
};
const reply = (status: number, body: unknown): HttpResponse => ({
	status,
	text: typeof body === 'string' ? body : JSON.stringify(body),
});
const completed = (output: string) =>
	reply(200, {
		status: 'completed',
		steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text: output }] }],
	});

function provider(response: HttpResponse, seen: HttpRequest[] = []) {
	return new GeminiProvider('secret-key', 'test-model', (request) => {
		seen.push(request);
		return Promise.resolve(response);
	});
}

describe('Gemini provider', () => {
	it('sends the pages without asking Google to store them', async () => {
		const seen: HttpRequest[] = [];
		await provider(completed(JSON.stringify(answer)), seen).analyse(pages);
		const body = JSON.parse(seen[0]?.body ?? '{}') as Record<string, unknown>;
		expect(body).toMatchObject({ model: 'test-model', store: false });
		expect(body.input).toContain('=== PAGE 1 ===');
		expect(seen[0]?.url).not.toContain('secret-key');
		expect(seen[0]?.headers['x-goog-api-key']).toBe('secret-key');
	});

	it('produces a graph with invented quotes flagged', async () => {
		const gemini = provider(completed(JSON.stringify(answer)));
		const graph = validateGraph(await gemini.analyse(pages), { path: 'a.pdf', title: 'a', pageCount: 1 }, gemini.name, pages);
		expect(graph.concepts[0]?.statements[0]?.evidence[0]?.quoteFound).toBe(true);
		expect(graph.concepts[1]?.statements[0]).toMatchObject({ origin: 'inferred', evidence: [{ quoteFound: false }] });
		expect(graph.relationships[0]?.origin).toBe('document');
	});

	it.each([
		[400, { error: { message: 'API key not valid.' } }, 'API key'],
		[403, {}, 'API key'],
		[404, {}, 'no model'],
		[429, {}, 'usage limit'],
		[503, '<html>', 'unavailable'],
		[200, { status: 'incomplete', steps: [] }, 'did not finish'],
		[200, 'not json', 'could not be read'],
	])('explains a %i reply', async (status, body, words) => {
		await expect(provider(reply(status, body)).analyse(pages)).rejects.toThrow(words);
	});

	it('explains cut-off JSON and network failure', async () => {
		await expect(provider(completed('{"concepts": [')).analyse(pages)).rejects.toThrow('incomplete data');
		const offline = new GeminiProvider('k', 'm', () => Promise.reject(new Error('x')));
		await expect(offline.test()).rejects.toThrow(AIError);
	});

	it('stops waiting after the time limit', async () => {
		const silent = new GeminiProvider('k', 'm', () => new Promise(() => {}), 10);
		await expect(silent.test()).rejects.toThrow('No reply');
	});

	const memory = () => {
		const values = new Map<string, string>();
		return {
			values,
			read: (key: string) => Promise.resolve(values.get(key) ?? null),
			write: (key: string, value: string) => {
				values.set(key, value);
				return Promise.resolve();
			},
		};
	};
	const counting = (cache: ReturnType<typeof memory>, depth: 'medium' | 'high', calls: string[], delay = 0, limit = 1000) =>
		new GeminiProvider('k', 'm', () => {
			calls.push('sent');
			return new Promise((resolve) => setTimeout(() => resolve(completed(JSON.stringify(answer))), delay));
		}, limit, depth, cache);

	it('reuses a saved result, but not across depths', async () => {
		const cache = memory();
		const calls: string[] = [];
		await counting(cache, 'medium', calls).analyse(pages);
		expect(await counting(cache, 'medium', calls).analyse(pages)).toEqual(answer);
		expect(calls).toHaveLength(1);
		await counting(cache, 'high', calls).analyse(pages);
		expect(calls).toHaveLength(2);
	});

	it('saves a reply that arrives after the time limit', async () => {
		const cache = memory();
		const calls: string[] = [];
		const gemini = counting(cache, 'medium', calls, 30, 5);
		await expect(gemini.analyse(pages)).rejects.toThrow('No reply');
		await new Promise((r) => setTimeout(r, 60));
		expect(await gemini.saved(pages)).toEqual(answer);
		expect(calls).toHaveLength(1);
	});

	it('does not send the same request twice at once', async () => {
		const cache = memory();
		const calls: string[] = [];
		const gemini = counting(cache, 'high', calls, 20);
		await Promise.all([gemini.analyse(pages), gemini.analyse(pages)]);
		expect(calls).toHaveLength(1);
	});

	it('passes the chosen depth to Gemini 3 models', async () => {
		const seen: HttpRequest[] = [];
		const gemini = new GeminiProvider('k', 'gemini-3.8-flash', (request) => {
			seen.push(request);
			return Promise.resolve(completed(JSON.stringify(answer)));
		});
		await gemini.analyse(pages);
		expect(seen[0]?.body).toContain('"thinking_level":"medium"');
	});

	it('refuses long documents without sending them', async () => {
		const seen: HttpRequest[] = [];
		const long = Array.from({ length: 41 }, (_, i) => ({ pageNumber: i + 1, blocks: [] }));
		await expect(provider(completed('{}'), seen).analyse(long)).rejects.toThrow('too long');
		expect(seen).toHaveLength(0);
	});
});
