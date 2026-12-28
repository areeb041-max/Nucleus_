// Splits long documents into parts, analyses them in turn and merges the results.
import { AIError, type AIProvider } from '../ai/provider';
import type { PageText } from '../pdf/extract';

/** How many parts the user can choose between. */
export const MIN_PARTS = 6;
export const MAX_PARTS = 10;
export const MAX_CHARACTERS = 600_000;
/** Waits between attempts when Gemini is busy, so at most three tries per part. */
export const RETRY_DELAYS = [15_000, 45_000];

export class Cancelled extends Error {}

const size = (page: PageText) => page.blocks.reduce((total, b) => total + b.text.length + 1, 0);

/** A part holds at least one whole page, so short PDFs have fewer parts. */
export function partRange(pageCount: number): { min: number; max: number } {
	return { min: Math.min(MIN_PARTS, pageCount), max: Math.min(MAX_PARTS, pageCount) };
}

/**
 * Splits into exactly `count` runs of whole pages with similar amounts of text.
 * Pages are never cut, so that page references stay correct.
 */
export function splitPages(pages: PageText[], count: number): PageText[][] {
	const total = pages.reduce((sum, p) => sum + size(p), 0);
	if (total > MAX_CHARACTERS) {
		throw new AIError('This PDF is too long for now (roughly 200 pages of text is the limit).');
	}
	const parts: PageText[][] = [];
	let next = 0;
	let used = 0;
	for (let index = 0; index < count && next < pages.length; index++) {
		const target = (total * (index + 1)) / count;
		// Leave at least one page for each part still to come.
		const last = pages.length - (count - index - 1);
		const part: PageText[] = [];
		while (next < last) {
			const page = pages[next]!;
			// Stop when adding the page would overshoot by more than it helps.
			if (part.length && used + size(page) / 2 > target) break;
			part.push(page);
			used += size(page);
			next++;
		}
		parts.push(part);
	}
	parts[parts.length - 1]?.push(...pages.slice(next));
	return parts;
}

interface RawConcept {
	id: string;
	name: string;
	statements: { text: string }[];
}
interface RawRelationship {
	from: string;
	to: string;
	label: string;
}
export interface Merged {
	concepts: RawConcept[];
	relationships: RawRelationship[];
}

const same = (text: unknown) => String(text).replace(/\s+/g, ' ').trim().toLowerCase();

/** Adds one part's result. Concepts with identical names are combined. */
export function merge(into: Merged, raw: unknown): void {
	const data = raw as Partial<Merged> | null;
	if (!Array.isArray(data?.concepts) || !Array.isArray(data.relationships)) {
		throw new AIError('Gemini returned data in the wrong shape. Try again.');
	}
	const byName = new Map(into.concepts.map((c) => [same(c.name), c]));
	const ids = new Map<string, string>();
	for (const concept of data.concepts) {
		if (!concept?.name || !Array.isArray(concept.statements)) continue;
		let target = byName.get(same(concept.name));
		if (!target) {
			target = { id: `c${into.concepts.length + 1}`, name: concept.name, statements: [] };
			into.concepts.push(target);
			byName.set(same(concept.name), target);
		}
		ids.set(concept.id, target.id);
		for (const statement of concept.statements) {
			if (!target.statements.some((s) => same(s.text) === same(statement.text))) {
				target.statements.push(statement);
			}
		}
	}
	// A later part may refer to an earlier concept by its name.
	const resolve = (end: string) => ids.get(end) ?? byName.get(same(end))?.id;
	for (const link of data.relationships) {
		const from = resolve(link.from);
		const to = resolve(link.to);
		if (!from || !to || from === to) continue;
		const repeated = into.relationships.some(
			(r) => r.from === from && r.to === to && same(r.label) === same(link.label),
		);
		if (!repeated) into.relationships.push({ ...link, from, to });
	}
}

function preamble(index: number, total: number, found: Merged): string {
	if (total === 1) return '';
	const names = found.concepts.slice(-60).map((c) => c.name);
	const earlier = names.length
		? ` Concepts found in earlier parts: ${JSON.stringify(names)}. Reuse a name exactly if the same concept appears, and you may use these names as "from" or "to" in relationships.`
		: '';
	return `This is part ${index + 1} of ${total} of a longer document. Return at most 8 concepts for this part.${earlier}\n\n`;
}

/** How many parts, from the start, already have a saved result. */
export async function countSaved(provider: AIProvider, parts: PageText[][]): Promise<number> {
	const found: Merged = { concepts: [], relationships: [] };
	let count = 0;
	for (const [index, part] of parts.entries()) {
		const saved = await provider.saved?.(part, preamble(index, parts.length, found));
		if (saved === undefined) break;
		merge(found, saved);
		count++;
	}
	return count;
}

export interface Progress {
	/** The part being analysed, starting at 0. */
	index: number;
	total: number;
	firstPage: number;
	lastPage: number;
	/** Set while waiting to try again. */
	retryIn?: number;
}

export interface Options {
	signal?: AbortSignal;
	onProgress?: (progress: Progress) => void;
	wait?: (ms: number) => Promise<void>;
}

/** Stops waiting when cancelled. A reply still on its way is saved by the provider. */
function unlessCancelled<T>(task: Promise<T>, signal?: AbortSignal): Promise<T> {
	if (!signal) return task;
	return new Promise((resolve, reject) => {
		const stop = () => reject(new Cancelled());
		if (signal.aborted) stop();
		signal.addEventListener('abort', stop, { once: true });
		task.then(resolve, reject).finally(() => signal.removeEventListener('abort', stop));
	});
}

export async function analyseInParts(
	provider: AIProvider,
	parts: PageText[][],
	{ signal, onProgress, wait = (ms) => new Promise((r) => window.setTimeout(r, ms)) }: Options = {},
): Promise<Merged> {
	const found: Merged = { concepts: [], relationships: [] };
	for (const [index, part] of parts.entries()) {
		const now: Progress = {
			index,
			total: parts.length,
			firstPage: part[0]?.pageNumber ?? 1,
			lastPage: part[part.length - 1]?.pageNumber ?? 1,
		};
		const context = preamble(index, parts.length, found);
		for (let attempt = 0; ; attempt++) {
			if (signal?.aborted) throw new Cancelled();
			onProgress?.(now);
			try {
				merge(found, await unlessCancelled(provider.analyse(part, context), signal));
				break;
			} catch (error) {
				const delay = RETRY_DELAYS[attempt];
				if (!(error instanceof AIError && error.retryable) || delay === undefined) throw error;
				onProgress?.({ ...now, retryIn: delay / 1000 });
				await unlessCancelled(wait(delay), signal);
			}
		}
	}
	return found;
}
