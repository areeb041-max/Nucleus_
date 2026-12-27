// Turns positioned text fragments from PDF.js into readable blocks.
// Pure functions: no Obsidian imports, so they can be tested on their own.

export interface TextItem {
	str: string;
	x: number;
	/** Distance from the bottom of the page (PDF coordinates). */
	y: number;
	width: number;
	size: number;
}

export interface Block {
	type: 'heading' | 'paragraph' | 'list-item' | 'table-row';
	text: string;
}

interface Line {
	text: string;
	x: number;
	end: number;
	y: number;
	size: number;
	cells: string[];
}

const BULLET = /^[•◦▪‣●○–*-]\s+/;
const NUMBERED = /^(\d{1,3}|[a-z])[.)]\s+/;

function median(values: number[]): number {
	const sorted = [...values].sort((a, b) => a - b);
	return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

/** Groups fragments on the same baseline, splitting where there is a wide gap. */
function toSegments(items: TextItem[]): Line[] {
	const rows: TextItem[][] = [];
	for (const item of [...items].sort((a, b) => b.y - a.y || a.x - b.x)) {
		const row = rows[rows.length - 1];
		const first = row?.[0];
		if (row && first && Math.abs(first.y - item.y) <= Math.max(first.size, item.size) * 0.4) {
			row.push(item);
		} else {
			rows.push([item]);
		}
	}

	const segments: Line[] = [];
	for (const row of rows) {
		let current: Line | undefined;
		for (const item of row.sort((a, b) => a.x - b.x)) {
			if (!item.str.trim()) continue;
			const gap = current ? item.x - current.end : 0;
			if (current && gap <= item.size * 1.5) {
				const space = gap > item.size * 0.15 && !current.text.endsWith(' ') ? ' ' : '';
				current.text += space + item.str;
				current.end = item.x + item.width;
				current.size = Math.max(current.size, item.size);
			} else {
				current = {
					text: item.str, x: item.x, end: item.x + item.width,
					y: item.y, size: item.size, cells: [],
				};
				segments.push(current);
			}
		}
	}
	for (const s of segments) s.text = s.text.replace(/\s+/g, ' ').trim();
	return segments;
}

/**
 * Puts segments in reading order. Two columns of long lines are read left then
 * right. Otherwise, segments sharing a baseline are treated as table cells.
 */
function toLines(segments: Line[], pageWidth: number): Line[] {
	const middle = pageWidth / 2;
	const left = segments.filter((s) => s.end <= middle + pageWidth * 0.02);
	const right = segments.filter((s) => s.x >= middle - pageWidth * 0.02);
	const isColumn = (side: Line[]) =>
		side.length >= 5 && median(side.map((s) => s.end - s.x)) > pageWidth * 0.25;

	if (isColumn(left) && isColumn(right)) {
		const ordered: Line[] = [];
		let l: Line[] = [];
		let r: Line[] = [];
		const flush = () => {
			ordered.push(...l, ...r);
			l = [];
			r = [];
		};
		for (const s of segments) {
			if (left.includes(s)) l.push(s);
			else if (right.includes(s)) r.push(s);
			else {
				// A full-width line (title, footer) ends the column section above it.
				flush();
				ordered.push(s);
			}
		}
		flush();
		return ordered;
	}

	const lines: Line[] = [];
	for (const s of segments) {
		const previous = lines[lines.length - 1];
		if (previous && Math.abs(previous.y - s.y) <= s.size * 0.4) {
			if (previous.cells.length === 0) previous.cells.push(previous.text);
			previous.cells.push(s.text);
			previous.text += ` ${s.text}`;
			previous.end = s.end;
		} else {
			lines.push({ ...s, cells: [] });
		}
	}
	return lines;
}

/** The most common font size, weighted by text length, is taken as body text. */
export function bodySize(items: TextItem[]): number {
	const weights = new Map<number, number>();
	for (const item of items) {
		const size = Math.round(item.size * 2) / 2;
		weights.set(size, (weights.get(size) ?? 0) + item.str.trim().length);
	}
	return [...weights].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
}

export function toBlocks(items: TextItem[], pageWidth: number, body = bodySize(items)): Block[] {
	const blocks: Block[] = [];
	let previous: Line | undefined;

	for (const line of toLines(toSegments(items), pageWidth)) {
		const last = blocks[blocks.length - 1];
		const step = previous ? previous.y - line.y : 0;
		const follows = step > 0 && step <= line.size * 1.7;

		if (line.cells.length > 1) {
			blocks.push({ type: 'table-row', text: line.cells.join(' | ') });
		} else if (line.size >= body * 1.15 && line.text.length <= 150) {
			if (last?.type === 'heading' && follows && previous?.size === line.size) {
				last.text += ` ${line.text}`;
			} else {
				blocks.push({ type: 'heading', text: line.text });
			}
		} else if (BULLET.test(line.text) || NUMBERED.test(line.text)) {
			blocks.push({ type: 'list-item', text: line.text.replace(BULLET, '• ') });
		} else if (
			follows &&
			(last?.type === 'paragraph' ||
				(last?.type === 'list-item' && previous && line.x > previous.x + 2))
		) {
			// Rejoin words that were hyphenated at the end of a line.
			last.text = /[a-z]-$/.test(last.text) && /^[a-z]/.test(line.text)
				? last.text.slice(0, -1) + line.text
				: `${last.text} ${line.text}`;
		} else {
			blocks.push({ type: 'paragraph', text: line.text });
		}
		previous = line;
	}
	return blocks;
}
