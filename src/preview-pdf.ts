// Connects the PDF modules to the vault.
import { App, loadPdfJs, normalizePath, Notice, TFile } from 'obsidian';
import { extractPdf, PdfError, type PageText, type PdfJs } from './pdf/extract';
import { safeName, unusedPath } from './pdf/paths';
import { renderPreview } from './pdf/preview';

const ROOT = 'Nucleus_';

async function ensureFolder(app: App, path: string): Promise<void> {
	if (!(await app.vault.adapter.exists(path))) await app.vault.createFolder(path);
}

async function extract(data: ArrayBuffer, notice: Notice): Promise<PageText[]> {
	const pdfjs = (await loadPdfJs()) as PdfJs;
	return extractPdf(pdfjs, data, (page, total) => {
		notice.setMessage(`Reading page ${page} of ${total}…`);
	});
}

async function writePreview(app: App, pdf: TFile, pages: PageText[]): Promise<void> {
	const exists = (path: string) => app.vault.adapter.exists(path);
	await ensureFolder(app, ROOT);
	const folder = await unusedPath(normalizePath(`${ROOT}/${safeName(pdf.basename)}`), '', exists);
	await app.vault.createFolder(folder);
	const notePath = `${folder}/Extraction preview.md`;
	const markdown = renderPreview(pdf.basename, pages, (page) =>
		app.fileManager.generateMarkdownLink(pdf, notePath, `#page=${page}`, `Open page ${page} in the PDF`),
	);
	const note = await app.vault.create(notePath, markdown);
	await app.workspace.getLeaf(true).openFile(note);
}

async function run(task: (notice: Notice) => Promise<void>): Promise<void> {
	const notice = new Notice('Reading PDF…', 0);
	try {
		await task(notice);
	} catch (error) {
		if (!(error instanceof PdfError)) console.error(error);
		new Notice(
			error instanceof PdfError ? error.message : 'Something went wrong while creating the preview.',
			10000,
		);
	} finally {
		notice.hide();
	}
}

export function previewVaultPdf(app: App, file: TFile): Promise<void> {
	return run(async (notice) => {
		await writePreview(app, file, await extract(await app.vault.readBinary(file), notice));
	});
}

export function importAndPreview(app: App, file: File): Promise<void> {
	return run(async (notice) => {
		const data = await file.arrayBuffer();
		// Read first, so that an unreadable file is never added to the vault.
		const pages = await extract(data, notice);
		await ensureFolder(app, ROOT);
		await ensureFolder(app, `${ROOT}/Sources`);
		const name = safeName(file.name.replace(/\.pdf$/i, ''));
		const path = await unusedPath(`${ROOT}/Sources/${name}`, '.pdf', (p) =>
			app.vault.adapter.exists(p),
		);
		await writePreview(app, await app.vault.createBinary(path, data), pages);
	});
}
