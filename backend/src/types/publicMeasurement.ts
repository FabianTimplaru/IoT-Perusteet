import type { Measurement } from './measurement';

export type PublicMeasurement = Omit<Measurement, 'rawAdc'>;