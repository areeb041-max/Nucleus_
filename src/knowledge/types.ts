// The canonical knowledge graph. It does not depend on any AI provider or output format.

/** Whether the source says it, or the analyser worked it out. */
export type Origin = 'document' | 'inferred';
/** Set only by the user. */
export type ReviewStatus = 'unreviewed' | 'approved' | 'rejected';

export interface Source {
	path: string;
	title: string;
	pageCount: number;
}

export interface Evidence {
	/** PDF page position, starting at 1. */
	page: number;
	quote: string;
	/** Filled in by validation: whether the quote appears on that page. */
	quoteFound: boolean;
}

/** One claim about a concept. Conflicting claims are kept side by side. */
export interface Statement {
	text: string;
	origin: Origin;
	evidence: Evidence[];
}

export interface Concept {
	id: string;
	name: string;
	statements: Statement[];
	reviewStatus: ReviewStatus;
}

export interface Relationship {
	id: string;
	from: string;
	to: string;
	label: string;
	origin: Origin;
	evidence: Evidence[];
	reviewStatus: ReviewStatus;
}

export interface KnowledgeGraph {
	version: 1;
	source: Source;
	/** Which analyser produced this, for example "mock". */
	analyser: string;
	concepts: Concept[];
	relationships: Relationship[];
}
