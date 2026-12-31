import { env } from '@/shared/config/env';
import { ApiError } from '@/shared/lib/api/api-error';
import { tokenStore } from '@/shared/lib/api/token-store';

interface LegacyRequestOptions {
    readonly method: 'PUT' | 'POST' | 'DELETE';
    readonly body?: unknown;
}

async function parseJsonBody(response: Response): Promise<unknown> {
    if (response.status === 204) {
        return undefined;
    }
    return response.json().catch((): null => null);
}

export async function legacyPluggyRequest<T>(path: string, options: LegacyRequestOptions): Promise<T> {
    const headers: Record<string, string> = {};
    const token: string | null = tokenStore.get();
    if (token !== null) {
        headers['authorization'] = `Bearer ${token}`;
    }
    if (options.body !== undefined) {
        headers['content-type'] = 'application/json';
    }
    const response: Response = await fetch(`${env.VITE_API_URL}${path}`, {
        method: options.method,
        credentials: 'include',
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body)
    });
    const parsed: unknown = await parseJsonBody(response);
    if (!response.ok) {
        throw ApiError.fromUnknown(parsed, response.status);
    }
    return parsed as T;
}
