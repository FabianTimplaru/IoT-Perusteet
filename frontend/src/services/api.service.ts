export class ApiError extends Error {
    public readonly status: number;

    constructor(status: number) {
        super(`HTTP error! status: ${status}`);
        this.name = 'ApiError';
        this.status = status;
    }
}

export async function apiFetch<T>(
    endpoint: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = import.meta.env.VITE_API_URL;
    const response = await fetch(`${baseUrl}${endpoint}`, options);

    if (!response.ok) {
        throw new ApiError(response.status);
    }

    const data = await response.json();
    return data as T;
}
