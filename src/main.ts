import { Plugin } from 'obsidian';
import { importAndPreview, previewVaultPdf } from './preview-pdf';
import { chooseComputerPdf } from './ui/choose-file';
import { PdfPicker } from './ui/pdf-picker';

/** Entry point. Obsidian creates this class when the plugin is enabled. */
export default class NucleusPlugin extends Plugin {
	onload(): void {
		// Commands appear in the command palette (Ctrl+P).
		this.addCommand({
			id: 'preview-vault-pdf',
			name: 'Preview text of a PDF in this vault',
			callback: () => {
				new PdfPicker(this.app, (file) => void previewVaultPdf(this.app, file)).open();
			},
		});
		this.addCommand({
			id: 'import-pdf',
			name: 'Import a PDF from computer and preview its text',
			callback: () => {
				chooseComputerPdf((file) => void importAndPreview(this.app, file));
			},
		});
	}
}
