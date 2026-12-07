import express, { Express, NextFunction, Request, Response } from 'express';
import { measurementSchema } from './schemas/measurement.schema';
import { measurementRangeSchema } from './schemas/measurementRange.schema';
import { settingsSchema } from './schemas/settings.schema';
import {
    upsertPushSubscription,
    deletePushSubscription
} from './storage/pushSubscription.store';
import {
    pushSubscriptionSchema,
    deletePushSubscriptionSchema
} from './schemas/pushSubscription.schema';
import type { Measurement } from './types/measurement';
import type { PublicMeasurement } from './types/publicMeasurement';
import { addMeasurement, getAggregatedMeasurements, getLatestMeasurement } from './storage/measurement.store';
import { getSettings, updateSettings } from './storage/settings.store';
import 'dotenv/config';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { initializeWebPush } from './services/notification.service';
import { checkMoistureWarning } from './services/moistureWarning.service';
import { startStatusNotificationService } from './services/statusNotification.service';

const app: Express = express();
const PORT = Number(process.env.PORT ?? 3000);
const DEVICE_TIMEOUT_MS = 5 * 60 * 1000;

// Rate limiter for push subscription endpoints
const pushSubscriptionLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: "Too many subscription requests"
    }
});

// SSE (Server-Sent Events) clients set
const clients = new Set<Response>();

// SSE helper function
function broadcastMeasurement(measurement: Measurement) {
    const publicMeasurement: PublicMeasurement = {
        temperature: measurement.temperature,
        airHumidity: measurement.airHumidity,
        moisture: measurement.moisture,
        timestamp: measurement.timestamp
    };
    const stringMeasurement = JSON.stringify(publicMeasurement);
    clients.forEach(client => {
        client.write(`event: measurement\ndata: ${stringMeasurement}\n\n`);
    });
}

// Enable CORS for the whitelisted origins
app.use(cors({
    origin: process.env.ALLOWED_ORIGINS?.split(',')
        .map((origin) => origin.trim()) ?? []
}));

// Middleware to parse JSON request bodies
app.use(express.json());

// Endpoint to check if the server is running
app.get('/', (req: Request, res: Response) => {
    res.send('ViherVahti api is running');
});

// Endpoint to check the status of the device and sensor
app.get('/api/status', async (req: Request, res: Response) => {
    const latestMeasurement = await getLatestMeasurement();
    const cutoffTime = new Date(Date.now() - DEVICE_TIMEOUT_MS);
    res.json({
        "device": "Pico 2 W",
        "sensor": "soil-moisture",
        "status": latestMeasurement && latestMeasurement.timestamp > cutoffTime ? "online" : "offline",
        "lastSeen": latestMeasurement?.timestamp ?? null
    });
});

// Endpoints for web push notifications
app.get('/api/push/public-key', (req: Request, res: Response) => {
    if (!process.env.VAPID_PUBLIC_KEY) {
        res.status(503).json({
            "error": "Vapid public key not configured!"
        });
        return;
    }
    res.status(200).json({
        publicKey: process.env.VAPID_PUBLIC_KEY
    });
});

app.post('/api/push/subscriptions',
    pushSubscriptionLimiter,
    async (req: Request, res: Response) => {
        const result = pushSubscriptionSchema.safeParse(req.body);

        if (result.success) {
            await upsertPushSubscription(result.data);
            res.status(200).json({
                "message": "Subscription added/updated successfully",
                "success": true
            });
        } else {
            res.status(400).json({
                "error": "Invalid subscription data"
            });
        }
    }
);

app.delete('/api/push/subscriptions',
    pushSubscriptionLimiter,
    async (req: Request, res: Response) => {
        const result = deletePushSubscriptionSchema.safeParse(req.body);

        if (result.success) {
            await deletePushSubscription(result.data.endpoint, result.data.auth);
            res.status(200).json({
                "message": "Subscription deleted successfully",
                "success": true
            });
        } else {
            res.status(400).json({
                "error": "Invalid subscription data"
            });
        }
    }
);

// Endpoint to get the current settings
app.get('/api/settings', async (req: Request, res: Response) => {
    res.status(200).json(await getSettings());
});

// Endpoint to get aggregated measurements for a selected time range
app.get('/api/measurements', async (req: Request, res: Response) => {
    const result = measurementRangeSchema.safeParse(req.query.range ?? 'day');
    if (!result.success) {
        res.status(400).json({
            "error": "Invalid measurement range"
        });
        return;
    }
    res.status(200).json(await getAggregatedMeasurements(result.data));
});

// Endpoint to get the latest measurement
app.get('/api/measurements/latest', async (req: Request, res: Response) => {
    const latestMeasurement = await getLatestMeasurement();
    if (latestMeasurement !== undefined) {
        res.status(200).json(latestMeasurement);
    } else {
        res.status(404).json({
            "error": "No measurements available"
        });
    }
});

// Endpoint to stream measurements to the client
app.get('/api/measurements/stream', (req: Request, res: Response) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.set("Connection", "keep-alive");
    clients.add(res);
    res.write(": connected\n\n");
    res.on("close", () => {
        clients.delete(res);
        console.log(clients.size, "clients connected");
    });
    console.log(clients.size, "clients connected");
});


// Endpoint to receive measurements from the device
// We use zod to validate the incoming data against the measurementSchema
app.post('/api/measurements', async (req: Request, res: Response) => {
    const authHeader = req.get("Authorization");
    const expectedAuth = `Bearer ${process.env.API_TOKEN}`;
    if (!process.env.API_TOKEN || authHeader !== expectedAuth) {
        res.status(401).json({
            "error": "Not authorised"
        });
        return;
    }
    const result = measurementSchema.safeParse(req.body);

    if (result.success) {
        const measurement: Measurement = {
            temperature: result.data.temperature,
            airHumidity: result.data.airHumidity,
            rawAdc: result.data.rawAdc,
            moisture: result.data.moisture,
            timestamp: new Date(),
        };

        console.log("Received measurement:", measurement);

        await addMeasurement(measurement);
        broadcastMeasurement(measurement);
        void checkMoistureWarning().catch(() => {
            console.error("Moisture warning check failed");
        });

        res.status(201).json({
            "message": "Measurements received",
            "success": true
        });
    } else {
        res.status(400).json({
            "error": "Invalid measurement data"
        });
    }
});

// Endpoint to update the settings
// We use zod to validate the incoming data against the settingsSchema
app.patch('/api/settings', async (req: Request, res: Response) => {
    const authHeader = req.get("Authorization");

    const authorized =
        Boolean(process.env.SETTINGS_TOKEN) &&
        authHeader === `Bearer ${process.env.SETTINGS_TOKEN}`;

    const result = settingsSchema.safeParse(req.body);

    if (!result.success) {
        res.status(400).json({
            error: "Invalid settings"
        });
        return;
    }

    const updated = await updateSettings(
        result.data,
        authorized
    );

    if (!updated) {
        res.status(authorized ? 500 : 401).json({
            error: authorized
                ? "Failed to update settings"
                : "Unauthorized threshold change"
        });
        return;
    }

    res.status(200).json(await getSettings());
});

// Error handling middleware
app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    console.error('Unhandled error:', err);
    if (res.headersSent) {
        return next(err);
    }
    let statusCode = 500;

    if (typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof err.status === 'number' &&
        Number.isInteger(err.status) &&
        err.status >= 400 &&
        err.status <= 599) {

        statusCode = err.status;
    }

    const message = statusCode >= 500
        ? "Internal server error"
        : "Invalid request";

    res.status(statusCode).json({ error: message });
});

initializeWebPush();
// Start the server
if (!process.env.API_TOKEN?.trim() || !process.env.SETTINGS_TOKEN) {
    console.error("API_TOKEN is not set in the environment variables. The server will not start.");
    process.exit(1);
}

if (Number.isInteger(PORT) && PORT > 0 && PORT < 65536) {
    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server is running on http://localhost:${PORT}`);
        startStatusNotificationService();
    });
} else {
    console.error(`Invalid PORT number: ${PORT}. Please set a valid port number between 1 and 65535.`);
    process.exit(1);
}
