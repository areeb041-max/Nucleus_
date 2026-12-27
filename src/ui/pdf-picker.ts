import { App, FuzzySuggestModal, TFile } from 'obsidian';

/** A searchable list of the PDF files in the vault. */
export class PdfPicker extends FuzzySuggestModal<TFile> {
	constructor(app: App, private readonly onPick: (file: TFile) => void) {
		super(app);
		this.setPlaceholder('Choose a PDF from this vault');
	}

	getItems(): TFile[] {
		return this.app.vault.getFiles().filter((f) => f.extension.toLowerCase() === 'pdf');
	}

	getItemText(file: TFile): string {
		return file.path;
	}

	onChooseItem(file: TFile): void {
		this.onPick(file);
	}
}
