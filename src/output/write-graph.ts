import type { KnowledgeGraph } from '../knowledge/types';
import { safeName, unusedPath } from '../pdf/paths';
import { buildCanvas } from './canvas';
import { renderConcept, renderIndex } from './markdown';

/** The few vault operations needed here, so this can be tested without Obsidian. */
export interface Store {
	exists(path: string): Promise<boolean>;
	createFolder(path: string): Promise<unknown>;
	create(path: string, content: string): Promise<unknown>;
}

/** Writes into a new folder, so existing files are never overwritten. */
export async function writeGraph(
	store: Store,
	root: string,
	graph: KnowledgeGraph,
	pageLink: (page: number, fromNote: string) => string,
): Promise<{ index: string; map: string }> {
	if (!(await store.exists(root))) await store.createFolder(root);
	const folder = await unusedPath(
		`${root}/${safeName(graph.source.title)}`, '', (path) => store.exists(path),
	);
	await store.createFolder(folder);
	await store.createFolder(`${folder}/Concepts`);

	const approved = graph.concepts.filter((c) => c.reviewStatus === 'approved');
	// Windows treats names that differ only in capitals as the same file.
	const used = new Set<string>();
	const files = new Map<string, { path: string; name: string }>();
	for (const concept of approved) {
		const base = safeName(concept.name);
		let name = base;
		for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base} ${n}`;
		used.add(name.toLowerCase());
		files.set(concept.id, { path: `${folder}/Concepts/${name}.md`, name });
	}
	const links = (from: string) => ({
		concept: (id: string) => {
			const file = files.get(id);
			return file ? `[[${file.path.slice(0, -3)}|${file.name}]]` : '';
		},
		page: (page: number) => pageLink(page, from),
	});

	await store.create(`${folder}/graph.json`, JSON.stringify(graph, null, 2));
	for (const concept of approved) {
		const path = files.get(concept.id)?.path ?? '';
		await store.create(path, renderConcept(concept, graph, links(path)));
	}
	const map = `${folder}/Map.canvas`;
	const paths = new Map([...files].map(([id, file]) => [id, file.path]));
	await store.create(map, JSON.stringify(buildCanvas(graph, paths), null, '\t'));

	const index = `${folder}/Index.md`;
	const mapLink = `\n[[${map}|Open the knowledge map]]\n`;
	await store.create(index, renderIndex(graph, links(index)) + mapLink);
	return { index, map };
}
