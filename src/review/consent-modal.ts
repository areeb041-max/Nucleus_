import { App, Modal, Setting } from 'obsidian';

/** Asks before any document text leaves the computer. Resolves false if closed. */
export function askToSend(
	app: App,
	details: { title: string; model: string; pages: number; characters: number },
): Promise<boolean> {
	return new Promise((resolve) => {
		let agreed = false;
		const modal = new (class extends Modal {
			onOpen(): void {
				this.setTitle('Send text to Google Gemini?');
				const lines = [
					`Document: ${details.title} (${details.pages} pages, ${details.characters.toLocaleString()} characters)`,
					`Model: ${details.model}`,
					'On the free tier, Google may use this text to improve its products, and people may read it.',
					'Do not send private, personal or confidential documents. You must be 18 or older.',
				];
				for (const text of lines) this.contentEl.createEl('p', { text });
				new Setting(this.contentEl)
					.addButton((b) => b.setButtonText('Cancel').onClick(() => this.close()))
					.addButton((b) =>
						b.setButtonText('Send').setCta().onClick(() => {
							agreed = true;
							this.close();
						}),
					);
			}

			onClose(): void {
				this.contentEl.empty();
				resolve(agreed);
			}
		})(app);
		modal.open();
	});
}
