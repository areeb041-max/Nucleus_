/** Makes a name that is safe for files on Windows and inside Obsidian links. */
export function safeName(name: string): string {
	const cleaned = name
		.replace(/[\\/:*?"<>|#^[\]]/g, ' ')
		.replace(/\s+/g, ' ')
		.slice(0, 80)
		.replace(/^[. ]+|[. ]+$/g, '');
	const reserved = /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(cleaned);
	return cleaned && !reserved ? cleaned : 'Document';
}

/** Returns the first unused path: "name", then "name 2", "name 3" and so on. */
export async function unusedPath(
	base: string,
	extension: string,
	exists: (path: string) => Promise<boolean>,
): Promise<string> {
	let path = `${base}${extension}`;
	for (let n = 2; await exists(path); n++) path = `${base} ${n}${extension}`;
	return path;
}
