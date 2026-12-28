import { App, Modal, Setting } from 'obsidian';

export interface Choice {
	/** Number of parts. */
	count: number;
	/** How many of those parts already have a saved result. */
	saved: number;
}

/**
 * Asks before any document text leaves the computer, and how many parts to use.
 * Resolves with the chosen number of parts, or null if cancelled.
 */
export function askToSend(
	app: App,
	details: {
		title: string;
		model: string;
		pages: number;
		characters: number;
		choices: Choice[];
		initial: number;
	},
): Promise<number | null> {
	return new Promise((resolve) => {
		let agreed = false;
		let count = details.initial;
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

				const first = details.choices[0]!.count;
				const last = details.choices[details.choices.length - 1]!.count;
				const setting = new Setting(this.contentEl).setName('Parts');
				const describe = () => {
					const saved = details.choices.find((c) => c.count === count)?.saved ?? 0;
					setting.setDesc(
						`${count} parts, about ${Math.round(details.characters / count).toLocaleString()} characters each. ` +
							`${count - saved} requests to send${saved ? `, ${saved} already saved` : ''}. ` +
							'A busy server may cause up to two retries each.',
					);
				};
				if (first < last) {
					setting.addSlider((slider) =>
						slider
							.setLimits(first, last, 1)
							.setValue(count)
							.setInstant(true)
							.onChange((value) => {
								count = value;
								describe();
							}),
					);
				}
				describe();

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
				resolve(agreed ? count : null);
			}
		})(app);
		modal.open();
	});
}
