import type { Measurement } from './../types/measurement';
import { pool } from './db';

export async function addMeasurement(measurement: Measurement): Promise<void> {
    await pool.query(`INSERT INTO measurements(
        temperature,
        air_humidity,
        raw_adc,
        moisture,
        timestamp)
        VALUES($1, $2, $3, $4, $5)`,
        [
            measurement.temperature,
            measurement.airHumidity,
            measurement.rawAdc,
            measurement.moisture,
            measurement.timestamp
        ]
    );
}

export async function getAllMeasurements(): Promise<Measurement[]> {
    const result = await pool.query<Measurement>(`
        SELECT 
            temperature,
            air_humidity AS "airHumidity",
            raw_adc AS "rawAdc",
            moisture,
            timestamp
        FROM measurements
        ORDER BY timestamp ASC, id ASC
        `);
    return result.rows;
}

export async function getLatestMeasurement(): Promise<Measurement | undefined> {
    const result = await pool.query<Measurement>(`
        SELECT 
            temperature,
            air_humidity AS "airHumidity",
            raw_adc AS "rawAdc",
            moisture,
            timestamp
        FROM measurements
        ORDER BY timestamp DESC, id DESC LIMIT 1
        `);
    return result.rows[0];
}