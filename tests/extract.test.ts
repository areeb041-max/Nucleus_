import { readFile } from 'node:fs/promises';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { describe, expect, it } from 'vitest';
import { extractPdf } from '../src/pdf/extract';
import { safeName, unusedPath } from '../src/pdf/paths';
import { escapeMarkdown, renderPreview } from '../src/pdf/preview';

async function load(name: string) {
	const file = await readFile(new URL(`./fixtures/${name}.pdf`, import.meta.url));
	const data = new Uint8Array(file).buffer;
	return extractPdf(pdfjs, data);
}

describe('extraction', () => {
	it('keeps pages, headings, paragraphs and lists', async () => {
		const pages = await load('single-column');
		expect(pages.map((p) => p.pageNumber)).toEqual([1, 2]);
		expect(pages[0]?.blocks).toEqual([
			{ type: 'heading', text: 'Cells and Energy' },
			{ type: 'paragraph', text: 'A cell is the basic unit of life. Every living organism is made of one or more cells.' },
			{ type: 'heading', text: 'Main parts' },
			{ type: 'list-item', text: '• Membrane' },
			{ type: 'list-item', text: '• Nucleus' },
			{ type: 'list-item', text: '1. Glycolysis happens first' },
			{ type: 'list-item', text: '2. Respiration follows' },
		]);
		expect(pages[1]?.blocks[0]?.text).toContain('mitochondria');
	});

	it('reads the left column before the right', async () => {
		const text = (await load('two-column'))[0]?.blocks.map((b) => b.text).join(' ') ?? '';
		expect(text.indexOf('Left column line 8')).toBeLessThan(text.indexOf('Right column line 1'));
		expect(text.startsWith('A Two Column Article')).toBe(true);
	});

	it('keeps table rows together', async () => {
		const rows = (await load('table'))[0]?.blocks.filter((b) => b.type === 'table-row');
		expect(rows?.map((r) => r.text)).toEqual(['Sample | Mass | Yield', 'Alpha | 12 | 80', 'Beta | 15 | 91']);
	});

	it.each([
		['scanned', 'scanned'],
		['password', 'password'],
		['damaged', 'damaged'],
	])('explains why a %s file cannot be read', async (name, word) => {
		await expect(load(name)).rejects.toThrow(word);
	});
});

describe('preview and file names', () => {
	it('neutralises links, images and HTML from a PDF', () => {
		expect(escapeMarkdown('![x](http://a) <img> [[y]]')).toBe('!\\[x\\](http://a) \\<img\\> \\[\\[y\\]\\]');
	});

	it('lists pages without text', () => {
		const note = renderPreview('T', [{ pageNumber: 1, blocks: [] }], () => 'link');
		expect(note).toContain('possibly images): 1');
		expect(note).toContain('## Page 1');
	});

	it('makes safe, unused names', async () => {
		expect(safeName('a/b:c [1]?')).toBe('a b c 1');
		expect(safeName('..')).toBe('Document');
		expect(safeName('CON')).toBe('Document');
		const taken = new Set(['x.pdf', 'x 2.pdf']);
		expect(await unusedPath('x', '.pdf', async (p) => taken.has(p))).toBe('x 3.pdf');
	});
});
