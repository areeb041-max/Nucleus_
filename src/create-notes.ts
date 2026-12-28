// Connects analysis, review and output to the vault.
import { App, Notice, TFile } from 'obsidian';
import { MockProvider } from './ai/mock-provider';
import type { AIProvider } from './ai/provider';
import type { KnowledgeGraph } from './knowledge/types';
import { validateGraph, GraphError } from './knowledge/validate';
import { writeGraph } from './output/write-graph';
import { PdfError } from './pdf/extract';
import { extract, importTitle, ROOT, saveImport } from './preview-pdf';
import { ReviewModal } from './review/review-modal';

function report(error: unknown): void {
	const known = error instanceof PdfError || error instanceof GraphError;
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

async function createNotes(app: App, document: Document): Promise<void> {
	const provider: AIProvider = new MockProvider();
	const notice = new Notice('Reading PDF…', 0);
	try {
		const data = await document.read();
		const pages = await extract(data, notice);
		const graph = validateGraph(
			await provider.analyse(pages),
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

export function createNotesFromVault(app: App, file: TFile): Promise<void> {
	return createNotes(app, {
		title: file.basename,
		path: file.path,
		read: () => app.vault.readBinary(file),
		keep: () => Promise.resolve(file),
	});
}

export function createNotesFromComputer(app: App, file: File): Promise<void> {
	return createNotes(app, {
		title: importTitle(file.name),
		path: '',
		read: () => file.arrayBuffer(),
		keep: (data) => saveImport(app, file.name, data),
	});
}
