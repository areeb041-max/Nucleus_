# Nucleus_
Open-source Obsidian plugin (early development) that will turn text-based PDFs into reviewed, source-referenced notes and Canvas maps. Desktop only.

It can extract PDF text and turn reviewed sample concepts (simple rules, not yet AI) into linked notes. Nothing is sent over the internet.

## Development
Requires Node.js 24 and Obsidian 1.11.4 or later.

1. `npm ci`
2. Put the path of a **test** vault in `test-vault.txt`.
3. `npm test`, then `npm run deploy`
4. Enable Nucleus_ under Settings → Community plugins.

AI assistants: start with `AI_HANDOFF.md`. Licence: MIT.
