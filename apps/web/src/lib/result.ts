export interface AppError {
	code: string;
	message: string;
}

export type Result<T> =
	| { data: T; error?: undefined }
	| { data?: undefined; error: AppError };
