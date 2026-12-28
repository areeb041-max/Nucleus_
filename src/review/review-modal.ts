import { App, ButtonComponent, Modal, Setting, ToggleComponent } from 'obsidian';
import type { Evidence, KnowledgeGraph } from '../knowledge/types';
import { applyReview } from './apply-review';

function describe(evidence: Evidence[]): string {
	if (!evidence.length) return 'No quoted evidence (inferred).';
	return evidence
		.map((e) => `Page ${e.page}: “${e.quote}”${e.quoteFound ? '' : ' (QUOTE NOT FOUND ON THIS PAGE)'}`)
		.join(' ');
}

/** Nothing is saved unless the user presses "Create notes". */
export class ReviewModal extends Modal {
	private readonly concepts = new Set<string>();
	private readonly relationships = new Set<string>();

	constructor(
		app: App,
		private readonly graph: KnowledgeGraph,
		private readonly onApprove: (reviewed: KnowledgeGraph) => void,
	) {
		super(app);
	}

	onOpen(): void {
		const { contentEl, graph } = this;
		this.setTitle(`Review: ${graph.source.title}`);
		if (graph.analyser === 'mock') {
			contentEl.createEl('p', {
				text: 'Sample data. These items come from simple rules, not from AI.',
			});
		}
		contentEl.createEl('p', {
			text: 'Tick what you want to keep. Closing this window saves nothing.',
		});

		const conceptToggles: [string, ToggleComponent][] = [];
		const relationshipToggles: [string, ToggleComponent][] = [];
		let create: ButtonComponent | undefined;
		const names = new Map(graph.concepts.map((c) => [c.id, c.name]));

		const refresh = () => {
			for (const [id, toggle] of relationshipToggles) {
				const link = graph.relationships.find((r) => r.id === id);
				const ready = !!link && this.concepts.has(link.from) && this.concepts.has(link.to);
				if (!ready && this.relationships.has(id)) toggle.setValue(false);
				toggle.setDisabled(!ready);
			}
			create?.setDisabled(this.concepts.size === 0);
		};
		const track = (set: Set<string>, id: string) => (on: boolean) => {
			if (on) set.add(id);
			else set.delete(id);
			refresh();
		};

		new Setting(contentEl).setName('Concepts').setHeading().addButton((button) =>
			button.setButtonText('Tick everything').onClick(() => {
				// Concepts first, so that their relationships become available.
				for (const [, toggle] of conceptToggles) toggle.setValue(true);
				for (const [, toggle] of relationshipToggles) toggle.setValue(true);
			}),
		);
		for (const concept of graph.concepts) {
			new Setting(contentEl)
				.setName(concept.name)
				.setDesc(describe(concept.statements.flatMap((s) => s.evidence)))
				.addToggle((toggle) => {
					conceptToggles.push([concept.id, toggle]);
					toggle.onChange(track(this.concepts, concept.id));
				});
		}

		if (graph.relationships.length) {
			new Setting(contentEl).setName('Relationships').setHeading();
		}
		for (const link of graph.relationships) {
			new Setting(contentEl)
				.setName(`${names.get(link.from)} → ${link.label} → ${names.get(link.to)}`)
				.setDesc(describe(link.evidence))
				.addToggle((toggle) => {
					relationshipToggles.push([link.id, toggle]);
					toggle.onChange(track(this.relationships, link.id));
				});
		}

		new Setting(contentEl)
			.addButton((button) => button.setButtonText('Cancel').onClick(() => this.close()))
			.addButton((button) => {
				create = button;
				button.setButtonText('Create notes').setCta().onClick(() => {
					button.setDisabled(true);
					this.close();
					this.onApprove(applyReview(graph, this.concepts, this.relationships));
				});
			});
		refresh();
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
