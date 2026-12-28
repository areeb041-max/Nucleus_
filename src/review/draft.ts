// Every change the user can make during review. Pure functions on the graph.
import type { Concept, KnowledgeGraph, Relationship, ReviewStatus, Statement } from '../knowledge/types';

export type Item = Concept | Relationship;

export function setStatus(item: Item, status: ReviewStatus): void {
	item.reviewStatus = status;
}

/** Changing the wording removes any earlier "verified" mark. */
export function editStatement(statement: Statement, text: string): void {
	if (text === statement.text) return;
	statement.text = text;
	statement.edited = true;
	statement.verified = false;
}

export function editLabel(link: Relationship, label: string): void {
	if (label === link.label) return;
	link.label = label;
	link.edited = true;
	link.verified = false;
}

export function deleteStatement(concept: Concept, statement: Statement): void {
	concept.statements = concept.statements.filter((s) => s !== statement);
}

/** Deleting a concept also deletes the relationships that need it. */
export function deleteConcept(graph: KnowledgeGraph, id: string): void {
	graph.concepts = graph.concepts.filter((c) => c.id !== id);
	graph.relationships = graph.relationships.filter((r) => r.from !== id && r.to !== id);
}

export function deleteRelationship(graph: KnowledgeGraph, id: string): void {
	graph.relationships = graph.relationships.filter((r) => r.id !== id);
}

export function approveRemaining(graph: KnowledgeGraph): void {
	for (const item of [...graph.concepts, ...graph.relationships]) {
		if (item.reviewStatus === 'unreviewed') item.reviewStatus = 'approved';
	}
}

/**
 * The graph to write out. Only approved items count, and a relationship needs
 * both of its concepts to be approved. The draft itself is not changed.
 */
export function finalise(graph: KnowledgeGraph): KnowledgeGraph {
	const approved = new Set(
		graph.concepts.filter((c) => c.reviewStatus === 'approved').map((c) => c.id),
	);
	return {
		...graph,
		concepts: graph.concepts.map((c) => ({
			...c,
			name: c.name.trim() || 'Unnamed concept',
			statements: c.statements.filter((s) => s.text.trim()),
			reviewStatus: approved.has(c.id) ? 'approved' : 'rejected',
		})),
		relationships: graph.relationships.map((r) => ({
			...r,
			label: r.label.trim() || 'is related to',
			reviewStatus:
				r.reviewStatus === 'approved' && approved.has(r.from) && approved.has(r.to)
					? 'approved'
					: 'rejected',
		})),
	};
}

/** A rough key for spotting names such as "Cell membrane" and "Cell membranes". */
function loose(name: string): string {
	return name
		.toLowerCase()
		.replace(/\([^)]*\)/g, '')
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim()
		.replace(/(?<=\p{L}{3})s\b/gu, '');
}

/** Other concepts that may be the same one. They are only pointed out, never merged. */
export function similarTo(graph: KnowledgeGraph, concept: Concept): Concept[] {
	const key = loose(concept.name);
	return graph.concepts.filter((c) => c !== concept && key !== '' && loose(c.name) === key);
}
