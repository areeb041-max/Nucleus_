/** Opens the system file dialog for a PDF on this computer. */
export function chooseComputerPdf(onPick: (file: File) => void): void {
	const input = createEl('input', { type: 'file', attr: { accept: '.pdf,application/pdf' } });
	input.addEventListener('change', () => {
		const file = input.files?.[0];
		if (file) onPick(file);
	});
	input.click();
}
