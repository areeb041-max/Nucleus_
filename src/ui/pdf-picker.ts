import { App, FuzzySuggestModal, TFile } from 'obsidian';
import { chooseComputerPdf } from './choose-file';

type Choice = TFile | 'import';

/** A searchable list: import a new PDF, or pick one already in the vault. */
export class PdfPicker extends FuzzySuggestModal<Choice> {
	constructor(
		app: App,
		private readonly onVaultFile: (file: TFile) => void,
		private readonly onComputerFile: (file: File) => void,
	) {
		super(app);
		this.setPlaceholder('Choose a PDF, or import one from your computer');
	}

	getItems(): Choice[] {
		const pdfs = this.app.vault.getFiles().filter((f) => f.extension.toLowerCase() === 'pdf');
		return ['import', ...pdfs];
	}

	getItemText(choice: Choice): string {
		return choice === 'import' ? 'Import from computer…' : choice.path;
	}

	onChooseItem(choice: Choice): void {
		if (choice === 'import') chooseComputerPdf(this.onComputerFile);
		else this.onVaultFile(choice);
	}
}
