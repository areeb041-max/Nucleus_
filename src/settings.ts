import { App, Notice, PluginSettingTab, requestUrl, SecretComponent, Setting } from 'obsidian';
import {
	DEFAULT_MODEL,
	GeminiProvider,
	TIMEOUT_MS,
	type Depth,
	type ResultCache,
	type Send,
} from './ai/gemini-provider';
import { AIError } from './ai/provider';
import type NucleusPlugin from './main';

export interface NucleusSettings {
	/** The NAME of the secret. The key itself is kept in Obsidian's secret storage. */
	secretName: string;
	model: string;
	depth: Depth;
}

export const DEFAULT_SETTINGS: NucleusSettings = { secretName: '', model: DEFAULT_MODEL, depth: 'medium' };

const send: Send = async (request) => {
	const response = await requestUrl({ ...request, method: 'POST', throw: false });
	return { status: response.status, text: response.text };
};

/** Keeps saved results in the plugin's own folder, outside your notes. */
export function vaultCache(app: App, folder: string): ResultCache & { clear(): Promise<void> } {
	const { adapter } = app.vault;
	const file = (key: string) => `${folder}/${key}.json`;
	return {
		read: async (key) => ((await adapter.exists(file(key))) ? adapter.read(file(key)) : null),
		write: async (key, value) => {
			if (!(await adapter.exists(folder))) await adapter.mkdir(folder);
			await adapter.write(file(key), value);
		},
		clear: async () => {
			if (await adapter.exists(folder)) await adapter.rmdir(folder, true);
		},
	};
}

export function geminiFrom(
	app: App,
	settings: NucleusSettings,
	cache?: ResultCache,
): GeminiProvider {
	const key = settings.secretName ? app.secretStorage.getSecret(settings.secretName) : null;
	if (!key) {
		throw new AIError('Add your Gemini API key first: Settings → Nucleus_.');
	}
	return new GeminiProvider(
		key.trim(),
		settings.model.trim() || DEFAULT_MODEL,
		send,
		TIMEOUT_MS,
		settings.depth,
		cache,
	);
}

export class NucleusSettingTab extends PluginSettingTab {
	constructor(app: App, private readonly plugin: NucleusPlugin) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		const { settings } = this.plugin;
		containerEl.empty();

		new Setting(containerEl)
			.setName('Gemini API key')
			.setDesc('Choose or create a secret that holds your key. Other plugins and people with access to this computer may be able to read it.')
			.addComponent((el) =>
				new SecretComponent(this.app, el).setValue(settings.secretName).onChange(async (name) => {
					settings.secretName = name ?? '';
					await this.plugin.saveData(settings);
				}),
			);

		new Setting(containerEl)
			.setName('Model')
			.setDesc(`Default: ${DEFAULT_MODEL}`)
			.addText((input) =>
				input.setValue(settings.model).onChange(async (value) => {
					settings.model = value;
					await this.plugin.saveData(settings);
				}),
			);

		new Setting(containerEl)
			.setName('Analysis depth')
			.setDesc('Deeper analysis is usually better but slower.')
			.addDropdown((dropdown) =>
				dropdown
					.addOptions({ low: 'Fast', medium: 'Balanced', high: 'Thorough' })
					.setValue(settings.depth)
					.onChange(async (value) => {
						settings.depth = value as Depth;
						await this.plugin.saveData(settings);
					}),
			);

		new Setting(containerEl)
			.setName('Saved results')
			.setDesc('Results are reused for the same PDF, model and depth. Clear them to analyse afresh.')
			.addButton((button) =>
				button.setButtonText('Clear').onClick(async () => {
					await this.plugin.cache.clear();
					new Notice('Saved results cleared.');
				}),
			);

		new Setting(containerEl)
			.setName('Test connection')
			.setDesc('Sends a few words to Gemini. No document is sent.')
			.addButton((button) =>
				button.setButtonText('Test').onClick(async () => {
					button.setDisabled(true);
					try {
						await geminiFrom(this.app, settings).test();
						new Notice('Gemini connection works.');
					} catch (error) {
						new Notice(error instanceof AIError ? error.message : 'The test failed.', 10000);
					}
					button.setDisabled(false);
				}),
			);
	}
}
