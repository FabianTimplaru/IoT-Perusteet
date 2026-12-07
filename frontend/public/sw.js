self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
    let payload = {
        title: 'ViherVahti',
        body: 'Uusi ilmoitus ViherVahdilta.'
    };

    if (event.data) {
        try {
            payload = event.data.json();
        } catch {
            payload.body = event.data.text();
        }
    }

    event.waitUntil(
        self.registration.showNotification(
            payload.title || 'ViherVahti',
            {
                body: payload.body || '',
                lang: 'fi'
            }
        )
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    event.waitUntil(
        self.clients.matchAll({
            type: 'window',
            includeUncontrolled: true
        }).then(async (clients) => {
            for (const client of clients) {
                if (
                    client.url.startsWith(self.registration.scope) &&
                    'focus' in client
                ) {
                    return client.focus();
                }
            }

            return self.clients.openWindow(
                self.registration.scope
            );
        })
    );
});