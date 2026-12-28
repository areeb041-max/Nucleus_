// Turns the approved graph into the open JSON Canvas format that Obsidian reads.
import type { KnowledgeGraph } from '../knowledge/types';

const WIDTH = 380;
const HEIGHT = 320;
const GAP_X = 240;
const GAP_Y = 160;

type Side = 'top' | 'right' | 'bottom' | 'left';

export interface Canvas {
	nodes: { id: string; type: 'file'; file: string; x: number; y: number; width: number; height: number }[];
	edges: { id: string; fromNode: string; fromSide: Side; toNode: string; toSide: Side; label: string }[];
}

/**
 * Lays cards out in a grid, filling rows alternately left-to-right and
 * right-to-left so that consecutive concepts stay next to each other.
 */
export function buildCanvas(graph: KnowledgeGraph, notePaths: ReadonlyMap<string, string>): Canvas {
	const concepts = graph.concepts.filter(
		(c) => c.reviewStatus === 'approved' && notePaths.has(c.id),
	);
	const columns = Math.ceil(Math.sqrt(concepts.length));
	const nodes: Canvas['nodes'] = concepts.map((concept, index) => {
		const row = Math.floor(index / columns);
		const position = index % columns;
		const column = row % 2 === 0 ? position : columns - 1 - position;
		return {
			id: concept.id,
			type: 'file',
			file: notePaths.get(concept.id) ?? '',
			x: column * (WIDTH + GAP_X),
			y: row * (HEIGHT + GAP_Y),
			width: WIDTH,
			height: HEIGHT,
		};
	});

	const byId = new Map(nodes.map((n) => [n.id, n]));
	const edges: Canvas['edges'] = [];
	for (const link of graph.relationships) {
		const from = byId.get(link.from);
		const to = byId.get(link.to);
		if (link.reviewStatus !== 'approved' || !from || !to) continue;
		let sides: [Side, Side];
		if (from.y === to.y) sides = from.x < to.x ? ['right', 'left'] : ['left', 'right'];
		else sides = from.y < to.y ? ['bottom', 'top'] : ['top', 'bottom'];
		edges.push({
			id: link.id,
			fromNode: link.from,
			fromSide: sides[0],
			toNode: link.to,
			toSide: sides[1],
			label: link.origin === 'inferred' && !link.verified ? `${link.label} (inferred)` : link.label,
		});
	}
	return { nodes, edges };
}
