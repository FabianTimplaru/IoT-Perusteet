import { useState, useEffect } from "react";
import type { Measurement } from "../types/measurement";
import type { DeviceStatus } from "../types/deviceStatus";
import { getLatestMeasurement } from "../services/measurement.service";
import { getStatus } from "../services/status.service";
import { ApiError } from "../services/api.service";

export function useMeasurements() {
    const [measurement, setMeasurement] = useState<Measurement | null>(null);
    const [deviceStatus, setDeviceStatus] = useState<DeviceStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [streamConnected, setStreamConnected] = useState(false);

    useEffect(() => {
        let ignore = false;
        let statusRevision = 0;
        let measurementRevision = 0;

        async function fetchLatestMeasurement() {
            const revision = ++measurementRevision;
            try {
                const data = await getLatestMeasurement();

                if (!ignore && revision === measurementRevision) {
                    setMeasurement(previous =>
                        previous === null ||
                            new Date(data.timestamp).getTime() >=
                            new Date(previous.timestamp).getTime()
                            ? data
                            : previous
                    );

                    setError(null);
                }
            } catch (err) {
                if (ignore || revision !== measurementRevision) {
                    return;
                }

                if (err instanceof ApiError && err.status === 404) {
                    setError(null);
                    return;
                }

                setError("Mittauspalveluun ei saatu yhteyttä.");
            }
        }
        async function fetchDeviceStatus() {
            const revision = ++statusRevision;
            try {
                const data = await getStatus();

                if (!ignore && revision === statusRevision) {
                    setDeviceStatus(data);
                }
            } catch {
                if (!ignore && revision === statusRevision) {
                    setDeviceStatus(null);
                }
            }
        }
        async function fetchInitialData() {
            await Promise.all([
                fetchLatestMeasurement(),
                fetchDeviceStatus()
            ]);

            if (!ignore) {
                setLoading(false);
            }
        }

        const eventSource = new EventSource(
            `${import.meta.env.VITE_API_URL}/api/measurements/stream`
        );

        eventSource.addEventListener('open', () => {
            if (!ignore) {
                setStreamConnected(true);
                void fetchInitialData();
            }
        });
        eventSource.addEventListener('measurement', (event) => {
            if (ignore) {
                return;
            }
            let data: Measurement;

            try {
                data = JSON.parse(event.data) as Measurement;
            } catch {
                console.error("Virheellinen SSE-mittausdata.");
                return;
            }
            setMeasurement(previous =>
                previous === null ||
                    new Date(data.timestamp).getTime() >=
                    new Date(previous.timestamp).getTime()
                    ? data
                    : previous
            );
            measurementRevision++;
            statusRevision++;
            setDeviceStatus({
                device: 'Pico 2 W',
                sensor: 'soil-moisture',
                status: 'online',
                lastSeen: data.timestamp
            });
            setError(null);
            setLoading(false);

        });
        eventSource.addEventListener('error', () => {
            if (!ignore) {
                setStreamConnected(false);
            }
        });

        const statusInterval = setInterval(() => {
            void fetchDeviceStatus();

            if (eventSource.readyState !== EventSource.OPEN) {
                void fetchLatestMeasurement();
            }
        }, 30_000);

        fetchInitialData();

        return () => {
            ignore = true;
            eventSource.close();
            clearInterval(statusInterval);
        };
    }, []);

    return {
        measurement,
        deviceStatus,
        loading,
        error,
        streamConnected
    };
}