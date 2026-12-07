import { apiFetch } from './api.service';

export async function getVapidPublicKey(): Promise<string> {
    const data = await apiFetch<{ publicKey: string; }>(
        '/api/push/public-key'
    );

    return data.publicKey;
}

export function convertVapidPublicKey(publicKey: string) {
    const padding = '='.repeat(
        (4 - publicKey.length % 4) % 4
    );

    const base64 = (publicKey + padding)
        .replace(/-/g, '+')
        .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const output = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; i++) {
        output[i] = rawData.charCodeAt(i);
    }

    return output;
}

export async function registerPushSubscription(
    subscription: PushSubscription
): Promise<void> {
    const data = subscription.toJSON();

    if (!data.keys?.p256dh || !data.keys?.auth) {
        throw new Error('Invalid push subscription');
    }

    await apiFetch('/api/push/subscriptions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            endpoint: subscription.endpoint,
            keys: {
                p256dh: data.keys.p256dh,
                auth: data.keys.auth
            }
        })
    });
}

export async function deletePushSubscription(
    subscription: PushSubscription
): Promise<void> {
    const data = subscription.toJSON();

    if (!data.keys?.auth) {
        throw new Error('Invalid push subscription');
    }

    await apiFetch('/api/push/subscriptions', {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            endpoint: subscription.endpoint,
            auth: data.keys.auth
        })
    });
}