import type { PageText } from '../pdf/extract';

/** Anything that can analyse a document. Its result is validated before use. */
export interface AIProvider {
	readonly name: string;
	/** `preamble` gives context when the pages are one part of a longer document. */
	analyse(pages: PageText[], preamble?: string): Promise<unknown>;
	/** A result saved earlier for exactly this request. Sends nothing. */
	saved?(pages: PageText[], preamble?: string): Promise<unknown>;
}

/** A failure whose message is safe and useful to show to the user. */
export class AIError extends Error {
	/** `retryable` marks temporary failures, such as a busy server. */
	constructor(message: string, readonly retryable = false) {
		super(message);
	}
}
