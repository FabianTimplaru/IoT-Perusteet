import type { Settings } from './../types/settings';
import { pool } from './db';

export async function getSettings(): Promise<Settings> {
    const result = await pool.query<Settings>(`
        SELECT
            min_moisture_threshold AS "minMoistureThreshold",
            moisture_warning_enabled AS "moistureWarningEnabled",
            status_notification_enabled AS "statusNotificationEnabled",
            status_notification_interval AS "statusNotificationInterval"
        FROM settings
        WHERE id = 1
        `);
    const settings = result.rows[0];

    if (settings === undefined) {
        throw new Error("Settings not found in database");
    }

    return settings;
}

export async function updateSettings(
    newSettings: Settings,
    authorized: boolean
): Promise<boolean> {
    const result = await pool.query(`
        UPDATE settings
        SET min_moisture_threshold = $1,
            moisture_warning_enabled = $2,
            status_notification_enabled = $3,
            status_notification_interval = $4
        WHERE id = 1
        AND (
            $5::boolean = true
            OR min_moisture_threshold = $1
        )
        `,
        [
            newSettings.minMoistureThreshold,
            newSettings.moistureWarningEnabled,
            newSettings.statusNotificationEnabled,
            newSettings.statusNotificationInterval,
            authorized
        ]
    );

    return result.rowCount === 1;
}