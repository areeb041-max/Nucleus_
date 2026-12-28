# Nucleus_
Open-source Obsidian plugin (early development) that will turn text-based PDFs into reviewed, source-referenced notes and Canvas maps. Desktop only.

It analyses short PDFs with Google Gemini (your own API key) and turns reviewed concepts into linked notes and a map. Document text is sent to Google only after you confirm; free-tier input may be used and reviewed by Google.

## Development
Requires Node.js 24 and Obsidian 1.11.4 or later.

1. `npm ci`
2. Put the path of a **test** vault in `test-vault.txt`.
3. `npm test`, then `npm run deploy`
4. Enable Nucleus_ under Settings → Community plugins.

AI assistants: start with `AI_HANDOFF.md`. Licence: MIT.
