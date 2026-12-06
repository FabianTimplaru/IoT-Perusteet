import { getAverageMoisture } from '../storage/measurement.store';
import { getSettings } from '../storage/settings.store';
import { sendNotification } from './notification.service';

let warningSent = false;
let checkInProgress = false;
const MOISTURE_HYSTERESIS = 5;

export async function checkMoistureWarning(): Promise<void> {
    if (checkInProgress) {
        return;
    }
    checkInProgress = true;

    try {
        const settings = await getSettings();

        if (!settings.moistureWarningEnabled) {
            warningSent = false;
            return;
        }

        const averageMoisture = await getAverageMoisture();

        if (averageMoisture === null) {
            return;
        }

        if (averageMoisture >= settings.minMoistureThreshold + MOISTURE_HYSTERESIS) {
            warningSent = false;
        }

        if (averageMoisture < settings.minMoistureThreshold && !warningSent) {
            await sendNotification({
                title: "Kastelumuistutus",
                body: `Mullan keskimääräinen kosteus on ${averageMoisture.toFixed(1)} %. Asetettu raja-arvo on ${settings.minMoistureThreshold} %.`
            });
            warningSent = true;
        }
    } finally {
        checkInProgress = false;
    }
}