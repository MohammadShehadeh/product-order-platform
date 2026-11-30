const ERROR_COPY: Record<string, string> = {
	NETWORK: 'Could not reach the service. Check that it is running.',
	VALIDATION_FAILED: 'Check the highlighted fields.',
	PRODUCTS_SERVICE_UNAVAILABLE:
		'The products service is unavailable. Try again shortly.',
	ORDER_PRODUCTS_NOT_FOUND:
		'That product no longer exists. Refresh and choose again.',
};

export const errorMessage = (code: string): string =>
	ERROR_COPY[code] ?? 'Something went wrong. Try again.';
