import { getLatestMeasurement } from '../storage/measurement.store';
import { getSettings } from '../storage/settings.store';
import { sendNotification } from './notification.service';

const DEVICE_TIMEOUT_MS = 5 * 60 * 1000;
const CHECK_INTERVAL_MS = 60 * 1000;

let offlineWarningSent = false;
let lastStatusNotification = Date.now();
let checkInProgress = false;
let previousInterval: number | null = null;

async function checkDeviceActivity(): Promise<void> {
    const latestMeasurement = await getLatestMeasurement();
    if (!latestMeasurement) {
        return;
    }
    const isOffline =
        Date.now() - latestMeasurement.timestamp.getTime() >= DEVICE_TIMEOUT_MS;

    if (!isOffline) {
        offlineWarningSent = false;
    }

    if (isOffline && !offlineWarningSent) {
        await sendNotification({
            title: "Yhteys laitteeseen on katkennut",
            body: "Mittalaitteelta ei ole vastaanotettu mittaustietoja viimeisen viiden minuutin aikana."
        });
        offlineWarningSent = true;
    }
}

async function periodicReport(): Promise<void> {
    const settings = await getSettings();

    if (!settings.statusNotificationEnabled) {
        lastStatusNotification = Date.now();
        previousInterval = null;
        return;
    }
    if (previousInterval !== settings.statusNotificationInterval) {
        previousInterval = settings.statusNotificationInterval;
        lastStatusNotification = Date.now();
        return;
    }

    const intervalMs =
        settings.statusNotificationInterval * 60 * 60 * 1000;
    const reportDue = Date.now() - lastStatusNotification >= intervalMs;
    if (!reportDue) {
        return;
    }
    const latestMeasurement = await getLatestMeasurement();
    if (!latestMeasurement) {
        return;
    }
    const isOffline =
        Date.now() - latestMeasurement.timestamp.getTime() >= DEVICE_TIMEOUT_MS;

    if (isOffline) {
        await sendNotification({
            title: "ViherVahdin tilanneraportti",
            body: "Mittalaite ei ole tällä hetkellä yhteydessä palvelimeen."
        });
    } else {
        await sendNotification({
            title: "ViherVahdin tilanneraportti",
            body:
                `Mullan kosteus: ${latestMeasurement.moisture.toFixed(1)} %.\n` +
                `Lämpötila: ${latestMeasurement.temperature.toFixed(1)} °C.\n` +
                `Ilmankosteus: ${latestMeasurement.airHumidity.toFixed(1)} %.`
        });
    }
    lastStatusNotification = Date.now();
}

async function checkStatusNotifications(): Promise<void> {
    if (checkInProgress) {
        return;
    }
    checkInProgress = true;
    try {
        await checkDeviceActivity().catch(() => {
            console.error("Device activity check failed");
        });

        await periodicReport().catch(() => {
            console.error("Periodic status report failed");
        });
    } finally {
        checkInProgress = false;
    }
}

export function startStatusNotificationService(): void {
    setInterval(() => {
        void checkStatusNotifications().catch(() => {
            console.error("Status notification check failed");
        });
    }, CHECK_INTERVAL_MS);
}