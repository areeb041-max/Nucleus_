// Unfinished reviews, saved so that they survive a restart.
import type { KnowledgeGraph } from '../knowledge/types';

export interface Files {
	exists(path: string): Promise<boolean>;
	read(path: string): Promise<string>;
	write(path: string, data: string): Promise<void>;
	mkdir(path: string): Promise<void>;
	list(path: string): Promise<{ files: string[] }>;
	remove(path: string): Promise<void>;
}

export interface Draft {
	id: string;
	updated: number;
	graph: KnowledgeGraph;
}

export class DraftStore {
	/** Writes happen one after another, so an older save cannot overwrite a newer one. */
	private queue: Promise<unknown> = Promise.resolve();

	constructor(private readonly files: Files, private readonly folder: string) {}

	private path(id: string): string {
		return `${this.folder}/${id}.json`;
	}

	private next<T>(task: () => Promise<T>): Promise<T> {
		const result = this.queue.then(task);
		this.queue = result.catch(() => {});
		return result;
	}

	async create(graph: KnowledgeGraph): Promise<Draft> {
		const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
		const draft = { id, updated: Date.now(), graph };
		await this.save(draft);
		return draft;
	}

	save(draft: Draft): Promise<void> {
		draft.updated = Date.now();
		const data = JSON.stringify(draft);
		return this.next(async () => {
			if (!(await this.files.exists(this.folder))) await this.files.mkdir(this.folder);
			await this.files.write(this.path(draft.id), data);
		});
	}

	load(id: string): Promise<Draft | null> {
		return this.next(async () => {
			if (!(await this.files.exists(this.path(id)))) return null;
			try {
				const draft = JSON.parse(await this.files.read(this.path(id))) as Draft;
				return draft.graph?.version === 1 ? draft : null;
			} catch {
				return null;
			}
		});
	}

	async list(): Promise<Draft[]> {
		if (!(await this.files.exists(this.folder))) return [];
		const { files } = await this.files.list(this.folder);
		const drafts: Draft[] = [];
		for (const file of files) {
			const draft = await this.load(file.slice(this.folder.length + 1).replace(/\.json$/, ''));
			if (draft) drafts.push(draft);
		}
		return drafts.sort((a, b) => b.updated - a.updated);
	}

	delete(id: string): Promise<void> {
		return this.next(async () => {
			if (await this.files.exists(this.path(id))) await this.files.remove(this.path(id));
		});
	}
}
