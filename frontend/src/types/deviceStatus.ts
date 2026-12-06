export type DeviceStatus = {
    device: string;
    sensor: string;
    status: 'online' | 'offline';
    lastSeen: string | null;
};