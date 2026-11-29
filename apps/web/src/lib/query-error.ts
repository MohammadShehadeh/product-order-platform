export class QueryError extends Error {
	constructor(readonly code: string) {
		super(code);
	}
}

export const errorCodeOf = (error: Error): string =>
	error instanceof QueryError ? error.code : 'NETWORK';
