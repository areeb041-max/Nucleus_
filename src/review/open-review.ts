import { App, FuzzySuggestModal } from 'obsidian';
import type { Draft, DraftStore } from '../storage/drafts';
import { REVIEW_VIEW } from './review-view';

export async function openReview(app: App, draftId: string): Promise<void> {
	const leaf = app.workspace.getLeaf(true);
	await leaf.setViewState({ type: REVIEW_VIEW, state: { draftId }, active: true });
}

class DraftPicker extends FuzzySuggestModal<Draft> {
	constructor(app: App, private readonly drafts: Draft[]) {
		super(app);
		this.setPlaceholder('Choose a saved review');
	}

	getItems(): Draft[] {
		return this.drafts;
	}

	getItemText(draft: Draft): string {
		return `${draft.graph.source.title} (${new Date(draft.updated).toLocaleString()})`;
	}

	onChooseItem(draft: Draft): void {
		void openReview(this.app, draft.id);
	}
}

export async function pickDraft(app: App, store: DraftStore): Promise<void> {
	new DraftPicker(app, await store.list()).open();
}
