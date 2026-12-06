import { z } from 'zod';

const ALLOWED_PUSH_HOSTS = [
    'fcm.googleapis.com',
    'updates.push.services.mozilla.com',
];

const ALLOWED_PUSH_SUFFIXES = [
    '.push.apple.com',
    '.notify.windows.com',
];

function isAllowedPushHost(hostname: string): boolean {
    const normalized = hostname.toLowerCase();
    return (
        ALLOWED_PUSH_HOSTS.includes(normalized) ||
        ALLOWED_PUSH_SUFFIXES.some((suffix) => normalized.endsWith(suffix))
    );
}

const pushEndpointSchema = z
    .url({ protocol: /^https$/ })
    .refine(
        (value) => {
            try {
                const url = new URL(value);
                return (
                    isAllowedPushHost(url.hostname) &&
                    url.pathname.length > 1 &&
                    url.username === '' &&
                    url.password === '' &&
                    url.port === ''
                );
            } catch {
                return false;
            }
        },
        {
            message:
                'Endpoint must be a valid HTTPS push URL from a supported browser push service',
        }
    );

export const pushSubscriptionSchema = z.object({
    endpoint: pushEndpointSchema,
    keys: z.object({
        p256dh: z.string().min(1),
        auth: z.string().min(1),
    }),
});

export const deletePushSubscriptionSchema = z.object({
    endpoint: pushEndpointSchema,
    auth: z.string().min(1)
});