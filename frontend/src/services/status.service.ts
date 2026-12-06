import { apiFetch } from './api.service';
import type { DeviceStatus } from '../types/deviceStatus';

export function getStatus(): Promise<DeviceStatus> {
    return apiFetch<DeviceStatus>('/api/status');
}