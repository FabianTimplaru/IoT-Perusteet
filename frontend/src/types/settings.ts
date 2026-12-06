export interface Settings {
    minMoistureThreshold: number;
    moistureWarningEnabled: boolean;
    statusNotificationEnabled: boolean;
    statusNotificationInterval: 1 | 6 | 12 | 24;
}