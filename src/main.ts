import { Plugin } from 'obsidian';
import { cancelAnalysis, createNotesFromComputer, createNotesFromVault, type Status } from './create-notes';
import { importAndPreview, previewVaultPdf, ROOT } from './preview-pdf';
import { pickDraft } from './review/open-review';
import { REVIEW_VIEW, ReviewView } from './review/review-view';
import { DEFAULT_SETTINGS, NucleusSettingTab, vaultCache, type NucleusSettings } from './settings';
import { DraftStore } from './storage/drafts';
import { PdfPicker } from './ui/pdf-picker';

/** Entry point. Obsidian creates this class when the plugin is enabled. */
export default class NucleusPlugin extends Plugin {
	settings: NucleusSettings = { ...DEFAULT_SETTINGS };

	cache!: ReturnType<typeof vaultCache>;

	async onload(): Promise<void> {
		this.cache = vaultCache(this.app, `${this.manifest.dir}/cache`);
		Object.assign(this.settings, (await this.loadData()) as Partial<NucleusSettings> | null);
		const drafts = new DraftStore(this.app.vault.adapter, `${this.manifest.dir}/drafts`);
		this.registerView(REVIEW_VIEW, (leaf) => new ReviewView(leaf, drafts, ROOT));
		this.addCommand({
			id: 'resume-review',
			name: 'Resume a review',
			callback: () => void pickDraft(this.app, drafts),
		});
		// Progress stays in the status bar, where a stray click cannot lose it unnoticed.
		const bar = this.addStatusBarItem();
		bar.addClass('mod-clickable');
		bar.hide();
		bar.addClass('nucleus-status');
		bar.setAttribute('aria-label', 'Click to cancel the analysis');
		const meter = bar.createEl('progress');
		meter.max = 1;
		const label = bar.createSpan();
		bar.addEventListener('click', cancelAnalysis);
		const status: Status = {
			show: (text, done) => {
				meter.value = done;
				label.setText(text);
				bar.show();
			},
			clear: () => bar.hide(),
		};
		this.register(cancelAnalysis);
		this.addCommand({ id: 'cancel-analysis', name: 'Cancel analysis', callback: cancelAnalysis });
		this.addSettingTab(new NucleusSettingTab(this.app, this));

		// Commands appear in the command palette (Ctrl+P).
		const commands = [
			{ id: 'create-notes-gemini', name: 'Create concept notes from a PDF', sample: false },
			{ id: 'create-notes', name: 'Create concept notes from a PDF (sample, no AI)', sample: true },
		];
		for (const { id, name, sample } of commands) {
			this.addCommand({
				id,
				name,
				callback: () => {
					const gemini = sample
					? undefined
					: { settings: this.settings, cache: this.cache, status };
					new PdfPicker(
						this.app,
						(file) => void createNotesFromVault(this.app, drafts, file, gemini),
						(file) => void createNotesFromComputer(this.app, drafts, file, gemini),
					).open();
				},
			});
		}
		this.addCommand({
			id: 'preview-pdf',
			name: 'Preview text of a PDF',
			callback: () => {
				new PdfPicker(
					this.app,
					(file) => void previewVaultPdf(this.app, file),
					(file) => void importAndPreview(this.app, file),
				).open();
			},
		});
	}
}
