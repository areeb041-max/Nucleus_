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
		await expect(silent.test()).rejects.toThrow('did not reply');
	});

	it('asks Gemini 3 models to think less', async () => {
		const seen: HttpRequest[] = [];
		const gemini = new GeminiProvider('k', 'gemini-3.8-flash', (request) => {
			seen.push(request);
			return Promise.resolve(completed('OK'));
		});
		await gemini.test();
		expect(seen[0]?.body).toContain('"thinking_level":"low"');
	});

	it('refuses long documents without sending them', async () => {
		const seen: HttpRequest[] = [];
		const long = Array.from({ length: 41 }, (_, i) => ({ pageNumber: i + 1, blocks: [] }));
		await expect(provider(completed('{}'), seen).analyse(long)).rejects.toThrow('too long');
		expect(seen).toHaveLength(0);
	});
});
