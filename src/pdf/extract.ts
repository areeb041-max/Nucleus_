import { bodySize, toBlocks, type Block, type TextItem } from './structure';

/** The small part of the PDF.js API that this module uses. */
export interface PdfJs {
	getDocument(source: { data: Uint8Array }): {
		promise: Promise<PdfDocument>;
		destroy(): Promise<void>;
	};
}

interface PdfDocument {
	numPages: number;
	getPage(pageNumber: number): Promise<{
		getViewport(options: { scale: number }): { width: number };
		getTextContent(): Promise<{ items: unknown[] }>;
	}>;
}

interface RawItem {
	str?: string;
	transform?: number[];
	width?: number;
}

export interface PageText {
	/** Position in the PDF, starting at 1. May differ from the printed number. */
	pageNumber: number;
	blocks: Block[];
}

export class PdfError extends Error {}

function explain(error: unknown): PdfError {
	const name = error instanceof Error ? error.name : '';
	if (name === 'PasswordException') {
		return new PdfError('This PDF is password-protected, so it cannot be read.');
	}
	return new PdfError('This file could not be read. It may be damaged or not a PDF.');
}

export async function extractPdf(
	pdfjs: PdfJs,
	data: ArrayBuffer,
	onProgress?: (page: number, total: number) => void,
): Promise<PageText[]> {
	// PDF.js takes ownership of the buffer it is given, so pass it a copy.
	const task = pdfjs.getDocument({ data: new Uint8Array(data.slice(0)) });
	try {
		const doc = await task.promise;
		const raw: { items: TextItem[]; width: number }[] = [];
		for (let n = 1; n <= doc.numPages; n++) {
			onProgress?.(n, doc.numPages);
			const page = await doc.getPage(n);
			const content = await page.getTextContent();
			const items: TextItem[] = [];
			// PDF.js also returns marker entries without text; those are skipped.
			for (const item of content.items as RawItem[]) {
				const [a = 0, b = 0, , , x = 0, y = 0] = item.transform ?? [];
				if (!item.str) continue;
				items.push({ str: item.str, x, y, width: item.width ?? 0, size: Math.hypot(a, b) });
			}
			raw.push({ items, width: page.getViewport({ scale: 1 }).width });
		}

		if (!raw.some((p) => p.items.some((i) => i.str.trim()))) {
			throw new PdfError(
				'No text found. This looks like a scanned PDF, which is not supported yet.',
			);
		}
		// Judge headings against the whole document, not one page at a time.
		const body = bodySize(raw.flatMap((p) => p.items));
		return raw.map((p, index) => ({
			pageNumber: index + 1,
			blocks: toBlocks(p.items, p.width, body),
		}));
	} catch (error) {
		throw error instanceof PdfError ? error : explain(error);
	} finally {
		await task.destroy();
	}
}
