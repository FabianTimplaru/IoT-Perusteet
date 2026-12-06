import { pool } from './db';
import type { PushSubscription } from '../types/pushSubscription';

export async function upsertPushSubscription(
    subscription: PushSubscription
): Promise<void> {
    await pool.query(`
    INSERT INTO push_subscriptions(endpoint, p256dh, auth)
    VALUES ($1, $2, $3)
    ON CONFLICT (endpoint) DO UPDATE SET
        p256dh = EXCLUDED.p256dh,
        auth = EXCLUDED.auth
    WHERE push_subscriptions.auth = EXCLUDED.auth
`, [
        subscription.endpoint,
        subscription.keys.p256dh,
        subscription.keys.auth
    ]);
}

export async function getPushSubscriptions(): Promise<PushSubscription[]> {
    const result = await pool.query<PushSubscription>(`
    SELECT 
        endpoint,
        json_build_object(
            'p256dh', p256dh,
            'auth', auth
        ) AS keys
    FROM push_subscriptions
    `);
    return result.rows;
}

export async function deletePushSubscription(
    endpoint: string,
    auth: string
): Promise<void> {
    await pool.query(`DELETE FROM push_subscriptions WHERE endpoint = $1 AND auth = $2`, [endpoint, auth]);
}