// Analyser output is untrusted. Everything is checked before it becomes a graph.
import type { PageText } from '../pdf/extract';
import type { Concept, Evidence, KnowledgeGraph, Origin, Relationship, Source, Statement } from './types';

export class GraphError extends Error {}

type Data = Record<string, unknown>;

function object(value: unknown): Data {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		throw new GraphError('The analysis result has the wrong shape.');
	}
	return value as Data;
}

function list(value: unknown): unknown[] {
	if (!Array.isArray(value)) throw new GraphError('The analysis result is missing a list.');
	return value;
}

function text(value: unknown): string {
	if (typeof value !== 'string' || !value.trim()) {
		throw new GraphError('The analysis result is missing some text.');
	}
	return value.trim();
}

function origin(value: unknown): Origin {
	return value === 'document' ? 'document' : 'inferred';
}

// Ignores differences in spacing, capitals, ligatures and quote or dash styles.
const squash = (s: string) =>
	s
		.normalize('NFKC')
		.replace(/[‘’]/g, "'")
		.replace(/[“”]/g, '"')
		.replace(/[‐-―]/g, '-')
		.replace(/\s+/g, ' ')
		.trim()
		.toLowerCase();

/** Builds a graph from raw analyser output. Invalid relationships are dropped. */
export function validateGraph(
	raw: unknown,
	source: Source,
	analyser: string,
	pages: PageText[],
): KnowledgeGraph {
	const pageText = new Map(
		pages.map((p) => [p.pageNumber, squash(p.blocks.map((b) => b.text).join(' '))]),
	);
	const evidence = (value: unknown): Evidence[] =>
		list(value).map((entry) => {
			const item = object(entry);
			const page = Number(item.page);
			const quote = text(item.quote);
			return { page, quote, quoteFound: pageText.get(page)?.includes(squash(quote)) ?? false };
		}).filter((e) => pageText.has(e.page));

	const data = object(raw);
	const ids = new Set<string>();
	const concepts: Concept[] = list(data.concepts).map((entry) => {
		const item = object(entry);
		const id = text(item.id);
		if (ids.has(id)) throw new GraphError('The analysis result repeats a concept.');
		ids.add(id);
		const statements: Statement[] = list(item.statements).map((s) => {
			const statement = object(s);
			const proof = evidence(statement.evidence);
			// A claim without a verifiable quote cannot be called document-supported.
			const supported = proof.some((e) => e.quoteFound);
			return {
				text: text(statement.text),
				origin: supported ? origin(statement.origin) : 'inferred',
				evidence: proof,
				conflicting: statement.conflicting === true,
			};
		});
		return { id, name: text(item.name), statements, reviewStatus: 'unreviewed' };
	});
	if (concepts.length === 0) throw new GraphError('No concepts were found in this PDF.');

	const relationships: Relationship[] = [];
	for (const entry of list(data.relationships)) {
		const item = object(entry);
		const from = text(item.from);
		const to = text(item.to);
		if (!ids.has(from) || !ids.has(to) || from === to) continue;
		const proof = evidence(item.evidence);
		relationships.push({
			id: `r${relationships.length + 1}`,
			from,
			to,
			label: text(item.label),
			origin: proof.some((e) => e.quoteFound) ? origin(item.origin) : 'inferred',
			evidence: proof,
			reviewStatus: 'unreviewed',
		});
	}
	return { version: 1, source, analyser, concepts, relationships };
}
