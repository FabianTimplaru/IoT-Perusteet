import { apiFetch } from './api.service';
import type { Settings } from '../types/settings';

export function getSettings(): Promise<Settings> {
    return apiFetch<Settings>('/api/settings');
}

export function updateSettings(
    settings: Settings,
    password?: string
): Promise<Settings> {
    const headers: Record<string, string> = {
        'Content-Type': 'application/json'
    };

    if (password) {
        headers.Authorization = `Bearer ${password}`;
    }

    return apiFetch<Settings>('/api/settings', {
        method: 'PATCH',
        headers,
        body: JSON.stringify(settings)
    });
}