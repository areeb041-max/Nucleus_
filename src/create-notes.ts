// Connects analysis, review and output to the vault.
import { App, Notice, TFile } from 'obsidian';
import { MockProvider } from './ai/mock-provider';
import { documentText, GeminiProvider, type ResultCache } from './ai/gemini-provider';
import { AIError, type AIProvider } from './ai/provider';
import type { KnowledgeGraph } from './knowledge/types';
import { validateGraph, GraphError } from './knowledge/validate';
import { writeGraph } from './output/write-graph';
import { PdfError } from './pdf/extract';
import { extract, importTitle, ROOT, saveImport } from './preview-pdf';
import { askToSend } from './review/consent-modal';
import { ReviewModal } from './review/review-modal';
import { geminiFrom, type NucleusSettings } from './settings';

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
	/** Called only after approval, so that cancelling saves nothing. */
	keep(data: ArrayBuffer): Promise<TFile>;
}

interface GeminiOptions {
	settings: NucleusSettings;
	cache: ResultCache;
}

/** Without settings, the sample provider is used and nothing is sent anywhere. */
async function createNotes(app: App, document: Document, gemini?: GeminiOptions): Promise<void> {
	const notice = new Notice('Reading PDF…', 0);
	try {
		// Fails early, before any reading, if there is no key.
		const provider: AIProvider = gemini
			? geminiFrom(app, gemini.settings, gemini.cache)
			: new MockProvider();
		const data = await document.read();
		const pages = await extract(data, notice);
		// A saved result needs no consent, because nothing is sent.
		const saved = provider instanceof GeminiProvider ? await provider.saved(pages) : undefined;
		if (saved !== undefined) {
			new Notice('Using the saved result. Nothing was sent.');
		} else if (gemini) {
			const agreed = await askToSend(app, {
				title: document.title,
				model: provider.name,
				pages: pages.length,
				characters: documentText(pages).length,
			});
			if (!agreed) return;
		}
		const started = Date.now();
		const tick = () => {
			const seconds = Math.round((Date.now() - started) / 1000);
			notice.setMessage(`Waiting for Gemini… ${seconds} seconds`);
		};
		let timer: number | undefined;
		if (gemini && saved === undefined) {
			tick();
			timer = window.setInterval(tick, 1000);
		}
		const raw = await provider.analyse(pages).finally(() => window.clearInterval(timer));
		const graph = validateGraph(
			raw,
			{ path: document.path, title: document.title, pageCount: pages.length },
			provider.name,
			pages,
		);
		const save = async (reviewed: KnowledgeGraph) => {
			const pdf = await document.keep(data);
			const store = {
				exists: (path: string) => app.vault.adapter.exists(path),
				createFolder: (path: string) => app.vault.createFolder(path),
				create: (path: string, content: string) => app.vault.create(path, content),
			};
			const source = { ...reviewed.source, path: pdf.path };
			const { map } = await writeGraph(store, ROOT, { ...reviewed, source }, (page, from) =>
				app.fileManager.generateMarkdownLink(pdf, from, `#page=${page}`, `Page ${page}`),
			);
			await app.workspace.openLinkText(map, '', true);
		};
		new ReviewModal(app, graph, (reviewed) => void save(reviewed).catch(report)).open();
	} catch (error) {
		report(error);
	} finally {
		notice.hide();
	}
}

export function createNotesFromVault(
	app: App,
	file: TFile,
	gemini?: GeminiOptions,
): Promise<void> {
	return createNotes(app, {
		title: file.basename,
		path: file.path,
		read: () => app.vault.readBinary(file),
		keep: () => Promise.resolve(file),
	}, gemini);
}

export function createNotesFromComputer(
	app: App,
	file: File,
	gemini?: GeminiOptions,
): Promise<void> {
	return createNotes(app, {
		title: importTitle(file.name),
		path: '',
		read: () => file.arrayBuffer(),
		keep: (data) => saveImport(app, file.name, data),
	}, gemini);
}
