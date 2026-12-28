// Copies the built plugin into the test vault named in test-vault.txt.
import { copyFile, mkdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

function fail(message) {
	console.error(`Deploy failed: ${message}`);
	process.exit(1);
}

const vault = (await readFile('test-vault.txt', 'utf8').catch(() => '')).trim();
if (!vault) fail('put the full path of your TEST vault in test-vault.txt.');

// Every Obsidian vault has a .obsidian folder. This guards against a wrong path.
const config = await stat(path.join(vault, '.obsidian')).catch(() => null);
if (!config?.isDirectory()) fail(`"${vault}" is not an Obsidian vault.`);

const target = path.join(vault, '.obsidian', 'plugins', 'nucleus');
await mkdir(target, { recursive: true });
for (const file of ['main.js', 'manifest.json', 'styles.css']) {
	await copyFile(file, path.join(target, file));
}
console.log(`Copied plugin to ${target}`);
