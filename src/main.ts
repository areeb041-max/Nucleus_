import { Notice, Plugin } from 'obsidian';

/** Entry point. Obsidian creates this class when the plugin is enabled. */
export default class NucleusPlugin extends Plugin {
	onload(): void {
		// Commands appear in the command palette (Ctrl+P).
		this.addCommand({
			id: 'check-plugin',
			name: 'Check plugin',
			callback: () => {
				new Notice('Nucleus_ is running.');
			},
		});
	}
}
