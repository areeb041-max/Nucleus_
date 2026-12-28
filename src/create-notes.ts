// Connects analysis, review and output to the vault.
import { App, Notice, TFile } from 'obsidian';
import { MockProvider } from './ai/mock-provider';
import { documentText, type ResultCache } from './ai/gemini-provider';
import { AIError, type AIProvider } from './ai/provider';
import { analyseInParts, Cancelled, countSaved, partRange, splitPages, type Progress } from './core/processing';
import { fraction, guessSeconds } from './core/progress';
import { validateGraph, GraphError } from './knowledge/validate';
import { PdfError } from './pdf/extract';
import { extract, importTitle, saveImport } from './preview-pdf';
import { askToSend, type Choice } from './review/consent-modal';
import { openReview } from './review/open-review';
import { geminiFrom, type NucleusSettings } from './settings';
import type { DraftStore } from './storage/drafts';

function report(error: unknown): void {
	const known =
		error instanceof PdfError || error instanceof GraphError || error instanceof AIError;
	if (!known) console.error(error);
	new Notice(known ? error.message : 'Something went wrong while creating notes.', 10000);
}

interface Document {
	title: string;
	/** Current vault path, or empty for a file that is not in the vault yet. */
	path: string;
	read(): Promise<ArrayBuffer>;
	/** Called once there is a result to review. */
	keep(data: ArrayBuffer): Promise<TFile>;
}

export interface Status {
	/** `done` is between 0 and 1. */
	show(text: string, done: number): void;
	clear(): void;
}

interface GeminiOptions {
	settings: NucleusSettings;
	cache: ResultCache;
	status: Status;
}

let running: AbortController | undefined;

export function cancelAnalysis(): void {
	running?.abort();
}

/** Without settings, the sample provider is used and nothing is sent anywhere. */
async function createNotes(
	app: App,
	drafts: DraftStore,
	document: Document,
	gemini?: GeminiOptions,
): Promise<void> {
	if (running) {
		new Notice('An analysis is already running. Cancel it first, or wait.');
		return;
	}
	const controller = new AbortController();
	running = controller;
	const notice = new Notice('Reading PDF…', 0);
	let timer: number | undefined;
	try {
		// Fails early, before any reading, if there is no key.
		const provider: AIProvider = gemini
			? geminiFrom(app, gemini.settings, gemini.cache)
			: new MockProvider();
		const data = await document.read();
		const pages = await extract(data, notice);
		// The sample provider sends nothing, so it always takes the whole document.
		let parts = [pages];
		if (gemini) {
			const { min, max } = partRange(pages.length);
			const choices: Choice[] = [];
			for (let count = min; count <= max; count++) {
				choices.push({ count, saved: await countSaved(provider, splitPages(pages, count)) });
			}
			// Start from the choice with the most saved work, so that resuming is automatic.
			const best = choices.reduce((a, b) => (b.saved > a.saved ? b : a));
			// Saved results need no consent, because nothing is sent.
			let count: number | null = best.count;
			if (best.saved === best.count) {
				new Notice('Using the saved result. Nothing was sent.');
			} else {
				count = await askToSend(app, {
					title: document.title,
					model: provider.name,
					pages: pages.length,
					characters: documentText(pages).length,
					choices,
					initial: best.count,
				});
			}
			if (count === null) return;
			parts = splitPages(pages, count);
		}
		notice.hide();

		let now: Progress | undefined;
		let partStarted = Date.now();
		let shown = 0;
		const durations: number[] = [];
		const show = () => {
			if (!gemini || !now) return;
			const elapsed = (Date.now() - partStarted) / 1000;
			const average = durations.reduce((a, b) => a + b, 0) / durations.length;
			const expected =
				average || guessSeconds(documentText(parts[now.index] ?? []).length, gemini.settings.depth);
			// Never moves backwards, even when a part is retried.
			shown = Math.max(shown, fraction(now.index, now.total, elapsed, expected));
			const where =
				now.total > 1
					? `part ${now.index + 1} of ${now.total}, pages ${now.firstPage}–${now.lastPage}`
					: `pages ${now.firstPage}–${now.lastPage}`;
			const wait = now.retryIn ? `Gemini busy, retrying in ${now.retryIn} s` : where;
			gemini.status.show(`Nucleus_: ${wait} · about ${Math.floor(shown * 100)}%`, shown);
		};
		if (gemini) timer = window.setInterval(show, 1000);
		const raw = await analyseInParts(provider, parts, {
			signal: controller.signal,
			onProgress: (progress) => {
				if (now && progress.index > now.index) {
					const seconds = (Date.now() - partStarted) / 1000;
					// Saved parts return at once and say nothing about Gemini's speed.
					if (seconds > 2) durations.push(seconds);
				}
				if (progress.index !== now?.index) partStarted = Date.now();
				now = progress;
				show();
			},
		});
		const graph = validateGraph(
			raw,
			{ path: document.path, title: document.title, pageCount: pages.length },
			provider.name,
			pages,
		);
		// The PDF must be in the vault so that pages can be opened during review.
		const pdf = await document.keep(data);
		graph.source.path = pdf.path;
		const draft = await drafts.create(graph);
		await openReview(app, draft.id);
	} catch (error) {
		if (error instanceof Cancelled) {
			new Notice('Cancelled. Finished parts are saved: run the command again to resume.', 10000);
		} else {
			report(error);
		}
	} finally {
		window.clearInterval(timer);
		gemini?.status.clear();
		notice.hide();
		running = undefined;
	}
}

export function createNotesFromVault(
	app: App,
	drafts: DraftStore,
	file: TFile,
	gemini?: GeminiOptions,
): Promise<void> {
	return createNotes(app, drafts, {
		title: file.basename,
		path: file.path,
		read: () => app.vault.readBinary(file),
		keep: () => Promise.resolve(file),
	}, gemini);
}

export function createNotesFromComputer(
	app: App,
	drafts: DraftStore,
	file: File,
	gemini?: GeminiOptions,
): Promise<void> {
	return createNotes(app, drafts, {
		title: importTitle(file.name),
		path: '',
		read: () => file.arrayBuffer(),
		keep: (data) => saveImport(app, file.name, data),
	}, gemini);
}
