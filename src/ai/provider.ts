import type { PageText } from '../pdf/extract';

/** Anything that can analyse a document. Its result is validated before use. */
export interface AIProvider {
	readonly name: string;
	analyse(pages: PageText[]): Promise<unknown>;
}

/** A failure whose message is safe and useful to show to the user. */
export class AIError extends Error {}
