import { describe, expect, it } from 'vitest';
import type { KnowledgeGraph, ReviewStatus } from '../src/knowledge/types';
import { buildCanvas } from '../src/output/canvas';

function graph(count: number, rejected: string[] = []): KnowledgeGraph {
	const status = (id: string): ReviewStatus => (rejected.includes(id) ? 'rejected' : 'approved');
	const ids = Array.from({ length: count }, (_, i) => `c${i + 1}`);
	return {
		version: 1,
		source: { path: 'a.pdf', title: 'a', pageCount: 1 },
		analyser: 'test',
		concepts: ids.map((id) => ({ id, name: id, statements: [], reviewStatus: status(id) })),
		relationships: ids.slice(1).map((to, i) => ({
			id: `r${i + 1}`, from: ids[i] ?? '', to, label: 'leads to',
			origin: 'inferred', evidence: [], reviewStatus: 'approved',
		})),
	};
}
const paths = (g: KnowledgeGraph) => new Map(g.concepts.map((c) => [c.id, `N/${c.id}.md`]));

describe('canvas', () => {
	it('leaves out rejected concepts and their connections', () => {
		const g = graph(3, ['c2']);
		const canvas = buildCanvas(g, paths(g));
		expect(canvas.nodes.map((n) => n.file)).toEqual(['N/c1.md', 'N/c3.md']);
		expect(canvas.edges).toEqual([]);
	});

	it('labels connections and marks inferred ones', () => {
		const g = graph(2);
		expect(buildCanvas(g, paths(g)).edges[0]).toMatchObject({
			fromNode: 'c1', toNode: 'c2', fromSide: 'right', toSide: 'left', label: 'leads to (inferred)',
		});
	});

	it.each([0, 1, 4, 7, 30])('never overlaps %i cards', (count) => {
		const g = graph(count);
		const { nodes } = buildCanvas(g, paths(g));
		expect(nodes).toHaveLength(count);
		for (const [i, a] of nodes.entries()) {
			for (const b of nodes.slice(i + 1)) {
				const apart = Math.abs(a.x - b.x) >= a.width || Math.abs(a.y - b.y) >= a.height;
				expect(apart).toBe(true);
			}
		}
	});
});
