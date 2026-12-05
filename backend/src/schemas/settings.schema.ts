import { z } from 'zod';

export const settingsSchema = z.object({
    minMoistureThreshold: z.number().min(10).max(50),
    moistureWarningEnabled: z.boolean(),
    statusNotificationEnabled: z.boolean(),
    statusNotificationInterval: z.union([z.literal(1), z.literal(6), z.literal(12), z.literal(24)]),
});