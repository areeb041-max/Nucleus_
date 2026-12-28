// Gemini reports nothing while it works, so progress within a part is an estimate.

const DEPTH = { low: 0.75, medium: 1, high: 1.5 };

/** A first guess at how long one request takes, in seconds. */
export function guessSeconds(characters: number, depth: keyof typeof DEPTH): number {
	return (30 + characters / 150) * DEPTH[depth];
}

/**
 * Between 0 and 1. Finished parts are counted exactly. The current part moves
 * quickly at first, then slows, and never reaches full until the reply arrives.
 */
export function fraction(done: number, total: number, elapsed: number, expected: number): number {
	const current = Math.min(0.95, 1 - Math.exp((-1.6 * elapsed) / Math.max(expected, 1)));
	return (done + current) / total;
}
