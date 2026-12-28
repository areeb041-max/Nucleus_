import type { Concept, Evidence, KnowledgeGraph } from '../knowledge/types';
import { escapeMarkdown } from '../pdf/preview';

export interface Links {
	concept(id: string): string;
	page(page: number): string;
}

const SAMPLE = '> Sample data made by simple rules, not by AI.';

function evidenceLines(evidence: Evidence[], links: Links): string[] {
	return evidence.map((e) => {
		const warning = e.quoteFound ? '' : ' **Quote not found on this page.**';
		return `> “${escapeMarkdown(e.quote)}” (${links.page(e.page)})${warning}`;
	});
}

export function renderConcept(concept: Concept, graph: KnowledgeGraph, links: Links): string {
	const out = ['---', 'generated-by: Nucleus_', 'review-status: approved', '---', ''];
	out.push(`# ${escapeMarkdown(concept.name)}`);
	if (graph.analyser === 'mock') out.push('', SAMPLE);

	for (const statement of concept.statements) {
		const label = statement.origin === 'document' ? 'From the document' : 'Inferred';
		out.push('', `**${label}:** ${escapeMarkdown(statement.text)}`, '');
		out.push(...evidenceLines(statement.evidence, links));
	}

	const related = graph.relationships.filter(
		(r) => r.reviewStatus === 'approved' && (r.from === concept.id || r.to === concept.id),
	);
	if (related.length) out.push('', '## Relationships', '');
	for (const r of related) {
		const note = r.origin === 'inferred' ? ' (inferred)' : '';
		out.push(`- ${links.concept(r.from)} ${escapeMarkdown(r.label)} ${links.concept(r.to)}${note}`);
		out.push(...evidenceLines(r.evidence, links).map((line) => `  ${line}`));
	}
	return `${out.join('\n')}\n`;
}

export function renderIndex(graph: KnowledgeGraph, links: Links): string {
	const out = [`# ${escapeMarkdown(graph.source.title)}`];
	if (graph.analyser === 'mock') out.push('', SAMPLE);
	out.push('', '## Concepts', '');
	for (const c of graph.concepts) {
		if (c.reviewStatus === 'approved') out.push(`- ${links.concept(c.id)}`);
	}
	return `${out.join('\n')}\n`;
}
