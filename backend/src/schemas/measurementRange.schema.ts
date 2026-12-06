import { z } from 'zod';

export const measurementRangeSchema = z.enum(['hour', 'day', 'week', 'month', 'year']);