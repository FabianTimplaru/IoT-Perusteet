import { useEffect, useState } from 'react';
import {
    getVapidPublicKey,
    convertVapidPublicKey,
    registerPushSubscription,
    deletePushSubscription
} from '../services/push.service';

export function usePushNotifications() {
    const [registration, setRegistration] =
        useState<ServiceWorkerRegistration | null>(null);

    const [subscribed, setSubscribed] = useState(false);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const supported =
        window.isSecureContext &&
        'serviceWorker' in navigator &&
        'PushManager' in window &&
        'Notification' in window;

    useEffect(() => {
        let ignore = false;

        async function initialize() {
            if (!supported) {
                setLoading(false);
                return;
            }

            try {
                await navigator.serviceWorker.register(
                    `${import.meta.env.BASE_URL}sw.js`,
                    {
                        scope: import.meta.env.BASE_URL
                    }
                );

                const workerRegistration =
                    await navigator.serviceWorker.ready;

                const subscription =
                    await workerRegistration.pushManager.getSubscription();

                if (!ignore) {
                    setRegistration(workerRegistration);
                    setSubscribed(subscription !== null);
                }
            } catch {
                if (!ignore) {
                    setError(
                        'Ilmoituspalvelun alustaminen epäonnistui.'
                    );
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        }

        void initialize();

        return () => {
            ignore = true;
        };
    }, [supported]);

    async function toggleNotifications() {
        if (!registration || busy) {
            return;
        }

        setBusy(true);
        setError(null);

        let createdSubscription: PushSubscription | null = null;

        try {
            if (!subscribed) {
                const permission =
                    Notification.permission === 'granted'
                        ? 'granted'
                        : await Notification.requestPermission();

                if (permission !== 'granted') {
                    setError(
                        'Ilmoitusten lähettämiseen ei ole lupaa. ' +
                        'Tarkista selaimen ilmoitusasetukset.'
                    );
                    return;
                }
            }

            const existingSubscription =
                await registration.pushManager.getSubscription();

            if (subscribed) {
                if (existingSubscription) {
                    await deletePushSubscription(
                        existingSubscription
                    );

                    await existingSubscription.unsubscribe();
                }
            } else {
                let subscription = existingSubscription;

                if (!subscription) {
                    const publicKey = await getVapidPublicKey();

                    subscription =
                        await registration.pushManager.subscribe({
                            userVisibleOnly: true,
                            applicationServerKey:
                                convertVapidPublicKey(publicKey)
                        });

                    createdSubscription = subscription;
                }

                await registerPushSubscription(subscription);
            }
        } catch (err) {
            console.error('Push subscription error:', err);

            if (createdSubscription) {
                try {
                    await createdSubscription.unsubscribe();
                } catch {
                    console.error(
                        'Failed to roll back push subscription'
                    );
                }
            }

            setError(
                subscribed
                    ? 'Ilmoitusten poistaminen käytöstä epäonnistui.'
                    : 'Ilmoitusten käyttöönotto epäonnistui.'
            );
        } finally {
            try {
                const subscription =
                    await registration.pushManager.getSubscription();

                setSubscribed(subscription !== null);
            } catch {
                setError(
                    'Ilmoitusten tilan tarkistaminen epäonnistui.'
                );
            }

            setBusy(false);
        }
    }

    return {
        subscribed,
        loading,
        busy,
        supported,
        available: registration !== null,
        error,
        toggleNotifications
    };
}