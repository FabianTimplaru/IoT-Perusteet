import type { Measurement } from './../types/measurement';
import { pool } from './db';
import type { MeasurementRange, AggregationInterval } from '../types/measurementRange';
import type { PublicMeasurement } from '../types/publicMeasurement';

const aggregationIntervals: Record<MeasurementRange, AggregationInterval> = {
    hour: '1 minute',
    day: '5 minutes',
    week: '30 minutes',
    month: '2 hours',
    year: '1 day'
};

const rangeIntervals: Record<MeasurementRange, string> = {
    hour: '1 hour',
    day: '1 day',
    week: '7 days',
    month: '30 days',
    year: '365 days'
};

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

export async function getAggregatedMeasurements(
    range: MeasurementRange
): Promise<PublicMeasurement[]> {
    const aggregationInterval = aggregationIntervals[range];
    const rangeInterval = rangeIntervals[range];
    const result = await pool.query<PublicMeasurement>(`
        SELECT
            date_bin(
                $1::interval,
                timestamp,
                '2000-01-01 00:00:00+00'::timestamptz
            ) AS timestamp,
            ROUND(AVG(air_humidity)::numeric, 2)::double precision AS "airHumidity",
            ROUND(AVG(moisture)::numeric, 2)::double precision AS moisture,
            ROUND(AVG(temperature)::numeric, 2)::double precision AS temperature
        FROM measurements
        WHERE timestamp >= NOW() - $2::interval
        GROUP BY 1
        ORDER BY 1 ASC
        `, [aggregationInterval, rangeInterval]);
    return result.rows;
}

export async function getLatestMeasurement(): Promise<PublicMeasurement | undefined> {
    const result = await pool.query<PublicMeasurement>(`
        SELECT 
            temperature,
            air_humidity AS "airHumidity",
            moisture,
            timestamp
        FROM measurements
        ORDER BY timestamp DESC, id DESC LIMIT 1
        `);
    return result.rows[0];
}

export async function getAverageMoisture(): Promise<number | null> {
    const result = await pool.query<{ averageMoisture: number | null; }>(`
        SELECT AVG(moisture)::double precision AS "averageMoisture"
        FROM measurements
        WHERE timestamp >= NOW() - INTERVAL '5 minutes'
        `);
    return result.rows[0]?.averageMoisture ?? null;
}