import { z } from 'zod';

export const measurementSchema = z.object({
    temperature: z.number().min(0).max(50),
    airHumidity: z.number().min(0).max(100),
    moisture: z.number().min(0).max(100),
    rawAdc: z.number().int().min(0).max(4095)
});