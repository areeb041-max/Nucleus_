import type { KnowledgeGraph } from '../knowledge/types';

/**
 * Records the user's choices. Anything not ticked is rejected, and a
 * relationship can only be approved if both of its concepts are.
 */
export function applyReview(
	graph: KnowledgeGraph,
	concepts: ReadonlySet<string>,
	relationships: ReadonlySet<string>,
): KnowledgeGraph {
	return {
		...graph,
		concepts: graph.concepts.map((c) => ({
			...c,
			reviewStatus: concepts.has(c.id) ? 'approved' : 'rejected',
		})),
		relationships: graph.relationships.map((r) => ({
			...r,
			reviewStatus:
				relationships.has(r.id) && concepts.has(r.from) && concepts.has(r.to)
					? 'approved'
					: 'rejected',
		})),
	};
}
