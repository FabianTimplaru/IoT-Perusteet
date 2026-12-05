CREATE TABLE settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    min_moisture_threshold DOUBLE PRECISION NOT NULL DEFAULT 30
        CHECK (min_moisture_threshold BETWEEN 10 AND 50),
    moisture_warning_enabled BOOLEAN NOT NULL DEFAULT false,
    status_notification_enabled BOOLEAN NOT NULL DEFAULT false,
    status_notification_interval INTEGER NOT NULL DEFAULT 6
        CHECK (status_notification_interval IN (1, 6, 12, 24))
);

ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

INSERT INTO settings (id) VALUES (1);