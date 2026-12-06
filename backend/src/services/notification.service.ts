import * as webpush from 'web-push';
import 'dotenv/config';
import type { NotificationPayload } from '../types/notification';
import {
    getPushSubscriptions,
    deletePushSubscription
} from '../storage/pushSubscription.store';

export function initializeWebPush(): void {
    if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY || !process.env.VAPID_SUBJECT) {
        throw new Error('VAPID keys and subject must be set in environment variables');
    }
    webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
}

export async function sendNotification(notification: NotificationPayload): Promise<void> {
    const subscriptions = await getPushSubscriptions();
    const payload = JSON.stringify(notification);
    for (const subscription of subscriptions) {
        try {
            await webpush.sendNotification(subscription, payload, {
                TTL: 300,
                timeout: 10000
            });
        } catch (error) {
            if (
                error instanceof webpush.WebPushError &&
                (error.statusCode === 410 || error.statusCode === 404)
            ) {
                try {
                    await deletePushSubscription(
                        subscription.endpoint,
                        subscription.keys.auth
                    );
                    console.log("Invalid or expired subscription removed");
                } catch (error) {
                    console.error("Failed to delete push subscription");
                }
            } else if (error instanceof webpush.WebPushError) {
                console.error(
                    "Push notification failed:",
                    error.statusCode
                );
            } else {
                console.error("Failed to send push notification");
            }
        }
    }
}