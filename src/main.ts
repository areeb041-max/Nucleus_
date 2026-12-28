import { Plugin } from 'obsidian';
import { createNotesFromComputer, createNotesFromVault } from './create-notes';
import { importAndPreview, previewVaultPdf } from './preview-pdf';
import { DEFAULT_SETTINGS, NucleusSettingTab, vaultCache, type NucleusSettings } from './settings';
import { PdfPicker } from './ui/pdf-picker';

/** Entry point. Obsidian creates this class when the plugin is enabled. */
export default class NucleusPlugin extends Plugin {
	settings: NucleusSettings = { ...DEFAULT_SETTINGS };

	cache!: ReturnType<typeof vaultCache>;

	async onload(): Promise<void> {
		this.cache = vaultCache(this.app, `${this.manifest.dir}/cache`);
		Object.assign(this.settings, (await this.loadData()) as Partial<NucleusSettings> | null);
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
					const gemini = sample ? undefined : { settings: this.settings, cache: this.cache };
					new PdfPicker(
						this.app,
						(file) => void createNotesFromVault(this.app, file, gemini),
						(file) => void createNotesFromComputer(this.app, file, gemini),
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
