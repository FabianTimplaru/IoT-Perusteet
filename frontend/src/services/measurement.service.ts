import type { Measurement } from "../types/measurement";
import type { MeasurementRange } from "../types/measurementRange";
import { apiFetch } from "./api.service";

export function getLatestMeasurement(): Promise<Measurement> {
    return apiFetch<Measurement>('/api/measurements/latest');
}

export function getMeasurements(range: MeasurementRange): Promise<Measurement[]> {
    return apiFetch<Measurement[]>(`/api/measurements?range=${range}`);
}