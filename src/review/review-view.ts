import { ItemView, MarkdownRenderer, Notice, TFile, ViewStateResult, WorkspaceLeaf } from 'obsidian';
import type { Concept, Evidence, KnowledgeGraph, Relationship } from '../knowledge/types';
import { provenance, renderConcept } from '../output/markdown';
import { writeGraph } from '../output/write-graph';
import type { Draft, DraftStore } from '../storage/drafts';
import * as edit from './draft';

export const REVIEW_VIEW = 'nucleus-review';

const MARKS = { unreviewed: '○', approved: '✓', rejected: '✗' };

export class ReviewView extends ItemView {
	private draftId = '';
	private draft: Draft | null = null;
	private selected = '';
	private listEl!: HTMLElement;
	private detailEl!: HTMLElement;
	private previewEl!: HTMLElement;
	private pdfLeaf: WorkspaceLeaf | null = null;
	private previewTimer: number | undefined;
	private busy = false;
	/** A destructive action waiting for its second click. */
	private armed = '';

	constructor(leaf: WorkspaceLeaf, private readonly drafts: DraftStore, private readonly root: string) {
		super(leaf);
	}

	getViewType(): string {
		return REVIEW_VIEW;
	}

	getDisplayText(): string {
		return this.draft ? `Review: ${this.draft.graph.source.title}` : 'Review';
	}

	getState(): Record<string, unknown> {
		return { draftId: this.draftId };
	}

	async setState(state: unknown, result: ViewStateResult): Promise<void> {
		this.draftId = (state as { draftId?: string } | null)?.draftId ?? '';
		this.draft = await this.drafts.load(this.draftId);
		this.selected = this.draft?.graph.concepts[0]?.id ?? '';
		this.render();
		await super.setState(state, result);
	}

	private save(): void {
		if (!this.draft) return;
		this.drafts.save(this.draft).catch((error) => {
			console.error(error);
			new Notice('Your review progress could not be saved.', 10000);
		});
	}

	/** Saves and redraws after a choice that changes what is on screen. */
	private changed(): void {
		this.save();
		this.render();
	}

	private confirmed(action: string, message: string): boolean {
		if (this.armed === action) {
			this.armed = '';
			return true;
		}
		this.armed = action;
		new Notice(message);
		return false;
	}

	private render(): void {
		const root = this.contentEl;
		root.empty();
		root.addClass('nucleus-review');
		const graph = this.draft?.graph;
		if (!graph) {
			root.createEl('p', { text: 'This review is finished or no longer exists.' });
			return;
		}

		const bar = root.createDiv({ cls: 'nucleus-bar' });
		bar.createEl('span', {
			text: graph.analyser === 'mock'
				? 'Sample data, not AI. Progress is saved automatically.'
				: 'AI results can be wrong: check each against its quote. Progress is saved automatically.',
		});
		const button = (text: string, action: () => void) =>
			bar.createEl('button', { text }).addEventListener('click', action);
		button('Approve all unreviewed', () => {
			edit.approveRemaining(graph);
			this.changed();
		});
		button('Create notes', () => void this.createNotes());
		button('Discard review', () => void this.discard());

		const body = root.createDiv({ cls: 'nucleus-body' });
		this.listEl = body.createDiv({ cls: 'nucleus-list' });
		this.detailEl = body.createDiv({ cls: 'nucleus-detail' });
		this.previewEl = this.detailEl.createDiv();
		this.renderList(graph);
		this.renderDetail(graph);
	}

	private title(graph: KnowledgeGraph, item: edit.Item): string {
		if ('name' in item) return item.name;
		const name = (id: string) => graph.concepts.find((c) => c.id === id)?.name ?? '?';
		return `${name(item.from)} → ${item.label} → ${name(item.to)}`;
	}

	private renderList(graph: KnowledgeGraph): void {
		const group = (heading: string, items: edit.Item[]) => {
			this.listEl.createEl('h4', { text: `${heading} (${items.length})` });
			for (const item of items) {
				const row = this.listEl.createEl('button', { cls: 'nucleus-item' });
				row.toggleClass('is-selected', item.id === this.selected);
				row.createSpan({ text: `${MARKS[item.reviewStatus]} ` });
				row.createSpan({ text: this.title(graph, item), attr: { 'data-id': item.id } });
				row.addEventListener('click', () => {
					this.selected = item.id;
					this.armed = '';
					this.render();
				});
			}
		};
		group('Concepts', graph.concepts);
		group('Relationships', graph.relationships);
	}

	/** Updates the list wording while the user types, without redrawing. */
	private relabel(graph: KnowledgeGraph): void {
		for (const item of [...graph.concepts, ...graph.relationships]) {
			this.listEl.querySelector(`[data-id="${item.id}"]`)?.setText(this.title(graph, item));
		}
		window.clearTimeout(this.previewTimer);
		this.previewTimer = window.setTimeout(() => this.renderPreview(graph), 500);
	}

	private renderDetail(graph: KnowledgeGraph): void {
		const concept = graph.concepts.find((c) => c.id === this.selected);
		const link = graph.relationships.find((r) => r.id === this.selected);
		const item = concept ?? link;
		const el = this.detailEl;
		if (!item) {
			el.createEl('p', { text: 'Choose an item on the left.' });
			return;
		}

		const actions = el.createDiv({ cls: 'nucleus-actions' });
		const action = (text: string, run: () => void, active = false) => {
			const button = actions.createEl('button', { text });
			button.toggleClass('mod-cta', active);
			button.addEventListener('click', run);
		};
		for (const [status, label] of [['approved', 'Approve'], ['rejected', 'Reject']] as const) {
			action(label, () => {
				edit.setStatus(item, status);
				this.changed();
			}, item.reviewStatus === status);
		}
		action('Delete', () => {
			if (!this.confirmed(item.id, 'Click "Delete" again. Related relationships are deleted too.')) return;
			if (concept) edit.deleteConcept(graph, concept.id);
			else edit.deleteRelationship(graph, item.id);
			this.selected = graph.concepts[0]?.id ?? '';
			this.changed();
		});

		if (concept) this.renderConceptForm(graph, concept);
		else if (link) this.renderRelationshipForm(graph, link);
		// The preview goes after the form.
		el.appendChild(this.previewEl);
		this.renderPreview(graph);
	}

	private renderEvidence(parent: HTMLElement, evidence: Evidence[]): void {
		if (!evidence.length) parent.createEl('p', { text: 'No quoted evidence.', cls: 'nucleus-muted' });
		for (const e of evidence) {
			const block = parent.createEl('blockquote', { text: `“${e.quote}” ` });
			if (!e.quoteFound) block.createEl('strong', { text: 'Quote not found on this page. ' });
			block.createEl('button', { text: `Open page ${e.page}` })
				.addEventListener('click', () => void this.openPage(e.page));
		}
	}

	private verifyBox(parent: HTMLElement, checked: boolean, set: (value: boolean) => void): HTMLInputElement {
		const label = parent.createEl('label', { cls: 'nucleus-verify' });
		const box = label.createEl('input', { type: 'checkbox' });
		box.checked = checked;
		label.appendText(' I checked this against the source');
		box.addEventListener('change', () => {
			set(box.checked);
			this.save();
			this.renderPreview(this.draft!.graph);
		});
		return box;
	}

	private renderConceptForm(graph: KnowledgeGraph, concept: Concept): void {
		const el = this.detailEl;
		el.createEl('h4', { text: 'Name' });
		const name = el.createEl('input', { type: 'text', value: concept.name, cls: 'nucleus-field' });
		name.addEventListener('input', () => {
			concept.name = name.value;
			this.save();
			this.relabel(graph);
		});

		const similar = edit.similarTo(graph, concept);
		if (similar.length) {
			el.createEl('p', {
				text: `Possibly the same as: ${similar.map((c) => c.name).join(', ')}. Delete or reject one if so.`,
				cls: 'nucleus-muted',
			});
		}

		el.createEl('h4', { text: 'Explanation' });
		for (const statement of concept.statements) {
			const card = el.createDiv({ cls: 'nucleus-statement' });
			const tag = card.createDiv({ cls: 'nucleus-muted' });
			const describe = () =>
				tag.setText(`• ${provenance(statement)}${statement.conflicting ? ' · CONFLICTING CLAIM' : ''}`);
			describe();
			const text = card.createEl('textarea', { cls: 'nucleus-field' });
			text.value = statement.text;
			let box: HTMLInputElement | null = null;
			text.addEventListener('input', () => {
				edit.editStatement(statement, text.value);
				if (box) box.checked = false;
				describe();
				this.save();
				this.relabel(graph);
			});
			this.renderEvidence(card, statement.evidence);
			box = this.verifyBox(card, !!statement.verified, (value) => {
				statement.verified = value;
				describe();
			});
			card.createEl('button', { text: 'Delete this point' }).addEventListener('click', () => {
				edit.deleteStatement(concept, statement);
				this.changed();
			});
		}
	}

	private renderRelationshipForm(graph: KnowledgeGraph, link: Relationship): void {
		const el = this.detailEl;
		el.createEl('h4', { text: 'Relationship' });
		const name = (id: string) => graph.concepts.find((c) => c.id === id)?.name ?? '?';
		el.createEl('p', { text: `From “${name(link.from)}” to “${name(link.to)}”` });
		const tag = el.createDiv({ cls: 'nucleus-muted', text: provenance(link) });
		const label = el.createEl('input', { type: 'text', value: link.label, cls: 'nucleus-field' });
		let box: HTMLInputElement | null = null;
		label.addEventListener('input', () => {
			edit.editLabel(link, label.value);
			if (box) box.checked = false;
			tag.setText(provenance(link));
			this.save();
			this.relabel(graph);
		});
		this.renderEvidence(el, link.evidence);
		box = this.verifyBox(el, !!link.verified, (value) => {
			link.verified = value;
			tag.setText(provenance(link));
		});
		if ([link.from, link.to].some((id) => graph.concepts.find((c) => c.id === id)?.reviewStatus !== 'approved')) {
			el.createEl('p', {
				text: 'This relationship is only kept if both of its concepts are approved.',
				cls: 'nucleus-muted',
			});
		}
	}

	private renderPreview(graph: KnowledgeGraph): void {
		const concept = graph.concepts.find((c) => c.id === this.selected);
		this.previewEl.empty();
		if (!concept) return;
		this.previewEl.createEl('h4', { text: 'Note preview' });
		const markdown = renderConcept(concept, edit.finalise(graph), {
			concept: (id) => `**${graph.concepts.find((c) => c.id === id)?.name ?? '?'}**`,
			page: (page) => `page ${page}`,
		}).replace(/^---[\s\S]*?---\n/, '');
		void MarkdownRenderer.render(this.app, markdown, this.previewEl.createDiv({ cls: 'nucleus-preview' }), '', this);
	}

	private async openPage(page: number): Promise<void> {
		const path = this.draft?.graph.source.path ?? '';
		if (!(this.app.vault.getAbstractFileByPath(path) instanceof TFile)) {
			new Notice('The PDF was moved or deleted.');
			return;
		}
		const { workspace } = this.app;
		// Reuse one PDF pane beside the review.
		if (!this.pdfLeaf?.view.containerEl.isConnected) this.pdfLeaf = workspace.getLeaf('split');
		workspace.setActiveLeaf(this.pdfLeaf, { focus: true });
		await workspace.openLinkText(`${path}#page=${page}`, '', false);
	}

	private async discard(): Promise<void> {
		const message = 'Click "Discard review" again to delete it. The PDF is kept.';
		if (!this.confirmed('discard', message)) return;
		await this.drafts.delete(this.draftId);
		this.leaf.detach();
	}

	private async createNotes(): Promise<void> {
		const graph = this.draft?.graph;
		if (!graph || this.busy) return;
		const final = edit.finalise(graph);
		if (!final.concepts.some((c) => c.reviewStatus === 'approved')) {
			new Notice('Approve at least one concept first.');
			return;
		}
		const pdf = this.app.vault.getAbstractFileByPath(graph.source.path);
		if (!(pdf instanceof TFile)) {
			new Notice('The PDF was moved or deleted, so page links cannot be made.', 10000);
			return;
		}
		this.busy = true;
		try {
			const { vault, fileManager, workspace } = this.app;
			const store = {
				exists: (path: string) => vault.adapter.exists(path),
				createFolder: (path: string) => vault.createFolder(path),
				create: (path: string, content: string) => vault.create(path, content),
			};
			const { map } = await writeGraph(store, this.root, final, (page, from) =>
				fileManager.generateMarkdownLink(pdf, from, `#page=${page}`, `Page ${page}`),
			);
			await this.drafts.delete(this.draftId);
			await workspace.openLinkText(map, '', true);
			this.leaf.detach();
		} catch (error) {
			console.error(error);
			new Notice('Something went wrong while creating notes. Your review is still saved.', 10000);
		} finally {
			this.busy = false;
		}
	}
}
