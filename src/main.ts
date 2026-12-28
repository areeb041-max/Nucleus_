import { Plugin } from 'obsidian';
import { createNotesFromComputer, createNotesFromVault } from './create-notes';
import { importAndPreview, previewVaultPdf } from './preview-pdf';
import { PdfPicker } from './ui/pdf-picker';

/** Entry point. Obsidian creates this class when the plugin is enabled. */
export default class NucleusPlugin extends Plugin {
	onload(): void {
		// Commands appear in the command palette (Ctrl+P).
		this.addCommand({
			id: 'create-notes',
			name: 'Create concept notes from a PDF (sample AI)',
			callback: () => {
				new PdfPicker(
					this.app,
					(file) => void createNotesFromVault(this.app, file),
					(file) => void createNotesFromComputer(this.app, file),
				).open();
			},
		});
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
