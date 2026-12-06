import { apiFetch } from './api.service';
import type { Settings } from '../types/settings';

export function getSettings(): Promise<Settings> {
    return apiFetch<Settings>('/api/settings');
}

export function updateSettings(settings: Settings, password: string): Promise<Settings> {
    return apiFetch<Settings>('/api/settings', {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${password}`
        },
        body: JSON.stringify(settings),
    });
}