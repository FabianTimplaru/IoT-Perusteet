import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import {
    X,
    Save,
    Droplets,
    Clock,
    Lock,
    Settings as SettingsIcon
} from 'lucide-react';

import type { Settings } from '../types/settings';
import {
    getSettings,
    updateSettings
} from '../services/settings.service';

import { ApiError } from '../services/api.service';

type SettingsPanelProps = {
    onClose: () => void;
};

const reportingIntervals = [1, 6, 12, 24] as const;

export default function SettingsPanel({
    onClose
}: SettingsPanelProps) {

    const [settings, setSettings] =
        useState<Settings | null>(null);

    const [originalSettings, setOriginalSettings] =
        useState<Settings | null>(null);

    const [password, setPassword] = useState('');
    const [passwordRequired, setPasswordRequired] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let ignore = false;

        async function fetchSettings() {
            try {
                const data = await getSettings();

                if (!ignore) {
                    setSettings(data);
                    setOriginalSettings(data);
                }
            } catch {
                if (!ignore) {
                    setError('Asetusten lataaminen epäonnistui.');
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        }

        void fetchSettings();

        return () => {
            ignore = true;
        };
    }, []);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (!settings || !originalSettings || saving) {
            return;
        }

        const thresholdChanged =
            settings.minMoistureThreshold !==
            originalSettings.minMoistureThreshold;

        const settingsChanged =
            thresholdChanged ||
            settings.moistureWarningEnabled !==
            originalSettings.moistureWarningEnabled ||
            settings.statusNotificationEnabled !==
            originalSettings.statusNotificationEnabled ||
            settings.statusNotificationInterval !==
            originalSettings.statusNotificationInterval;

        if (!settingsChanged) {
            onClose();
            return;
        }

        if (thresholdChanged && !passwordRequired) {
            setPasswordRequired(true);
            setError(null);
            return;
        }

        if (passwordRequired && !password) {
            return;
        }

        setSaving(true);
        setError(null);

        try {
            await updateSettings(
                settings,
                passwordRequired ? password : undefined
            );

            setPassword('');
            onClose();

        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                if (!passwordRequired) {
                    setError(
                        'Raja-arvo on saattanut muuttua. ' +
                        'Sulje asetukset ja avaa ne uudelleen.'
                    );
                } else {
                    setError('Virheellinen salasana.');
                }
            } else {
                setError(
                    'Asetusten tallentaminen epäonnistui.'
                );
            }
        } finally {
            setSaving(false);
        }
    }

    return (
        <section
            className="settings-panel"
            id="settings-panel"
        >
            <div className="settings-header">
                <div className="settings-heading">
                    <SettingsIcon size={28} />

                    <div>
                        <h2>Asetukset</h2>

                        <p>
                            Hallitse ViherVahdin toimintaa
                            ja ilmoituksia.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    className="icon-button"
                    aria-label="Sulje asetukset"
                    onClick={onClose}
                    disabled={saving}
                >
                    <X size={24} />
                </button>
            </div>

            {loading && (
                <p className="settings-loading">
                    Ladataan asetuksia...
                </p>
            )}

            {settings && (
                <form
                    className="settings-form"
                    onSubmit={handleSubmit}
                >
                    <div className="settings-grid">

                        {/* Watering reminders */}

                        <fieldset
                            className="settings-card"
                            disabled={saving || passwordRequired}
                            aria-label="Kastelumuistutukset"
                        >
                            <label className="settings-toggle">
                                <span className="settings-category">
                                    <span className="settings-category-icon">
                                        <Droplets size={23} />
                                    </span>

                                    <span>
                                        <strong>
                                            Kastelumuistutukset
                                        </strong>

                                        <small>
                                            Ilmoitus mullan kuivuessa
                                        </small>
                                    </span>
                                </span>

                                <input
                                    type="checkbox"
                                    checked={
                                        settings.moistureWarningEnabled
                                    }
                                    onChange={(event) =>
                                        setSettings({
                                            ...settings,
                                            moistureWarningEnabled:
                                                event.target.checked
                                        })
                                    }
                                />
                            </label>

                            <hr className="settings-divider" />

                            <div className="settings-field">
                                <label htmlFor="moisture-threshold">
                                    Mullan kosteuden alaraja
                                </label>

                                <output
                                    className="threshold-value"
                                    htmlFor="moisture-threshold"
                                >
                                    {settings.minMoistureThreshold} %
                                </output>

                                <input
                                    id="moisture-threshold"
                                    className="threshold-slider"
                                    type="range"
                                    min={10}
                                    max={50}
                                    step={1}
                                    value={
                                        settings.minMoistureThreshold
                                    }
                                    onChange={(event) =>
                                        setSettings({
                                            ...settings,
                                            minMoistureThreshold:
                                                Number(event.target.value)
                                        })
                                    }
                                />

                                <div className="threshold-labels">
                                    <span>10 %</span>
                                    <span>50 %</span>
                                </div>
                            </div>

                            <p className="settings-hint">
                                Muistutus, kun keskimääräinen
                                kosteus alittaa raja-arvon.
                            </p>
                        </fieldset>

                        {/* Periodic reports */}

                        <fieldset
                            className="settings-card"
                            disabled={saving || passwordRequired}
                            aria-label="Tilanneraportit"
                        >
                            <label className="settings-toggle">
                                <span className="settings-category">
                                    <span className="settings-category-icon">
                                        <Clock size={23} />
                                    </span>

                                    <span>
                                        <strong>Tilanneraportit</strong>

                                        <small>
                                            Säännöllinen yhteenveto
                                        </small>
                                    </span>
                                </span>

                                <input
                                    type="checkbox"
                                    checked={
                                        settings.statusNotificationEnabled
                                    }
                                    onChange={(event) =>
                                        setSettings({
                                            ...settings,
                                            statusNotificationEnabled:
                                                event.target.checked
                                        })
                                    }
                                />
                            </label>

                            <hr className="settings-divider" />

                            <div className="settings-field">
                                <span className="settings-field-label">
                                    Raportointiväli
                                </span>

                                <div className="interval-buttons">
                                    {reportingIntervals.map(interval => (
                                        <button
                                            key={interval}
                                            type="button"
                                            className={
                                                `interval-button ${settings.statusNotificationInterval
                                                    === interval
                                                    ? 'selected'
                                                    : ''
                                                }`
                                            }
                                            aria-pressed={
                                                settings.statusNotificationInterval
                                                === interval
                                            }
                                            disabled={
                                                !settings.statusNotificationEnabled
                                            }
                                            onClick={() =>
                                                setSettings({
                                                    ...settings,
                                                    statusNotificationInterval:
                                                        interval
                                                })
                                            }
                                        >
                                            {interval} h
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <p className="settings-hint">
                                Mittausarvot lähetetään valitun
                                aikavälin mukaisesti.
                            </p>
                        </fieldset>
                    </div>

                    {/* Password confirmation */}

                    {passwordRequired && (
                        <div className="password-confirmation">
                            <div className="password-heading">
                                <Lock size={22} />
                                <strong>
                                    Vahvista raja-arvon muutos
                                </strong>
                            </div>

                            <p className="settings-hint">
                                Raja-arvon muuttaminen edellyttää
                                salasanaa.
                            </p>

                            <div className="settings-field">
                                <label htmlFor="settings-password">
                                    Asetusten salasana
                                </label>

                                <input
                                    id="settings-password"
                                    type="password"
                                    placeholder="Syötä salasana"
                                    value={password}
                                    autoComplete="off"
                                    autoFocus
                                    required
                                    disabled={saving}
                                    onChange={(event) =>
                                        setPassword(event.target.value)
                                    }
                                />
                            </div>

                            <button
                                type="button"
                                className="secondary-button"
                                disabled={saving}
                                onClick={() => {
                                    setPasswordRequired(false);
                                    setPassword('');
                                    setError(null);
                                }}
                            >
                                Peruuta
                            </button>
                        </div>
                    )}

                    {error && (
                        <p className="error-message" role="alert">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="primary-button"
                        disabled={
                            saving ||
                            (passwordRequired && !password)
                        }
                    >
                        <Save size={19} />

                        {saving
                            ? 'Tallennetaan...'
                            : passwordRequired
                                ? 'Vahvista ja tallenna'
                                : 'Tallenna asetukset'}
                    </button>

                    <p className="settings-shared-notice">
                        Asetukset koskevat kaikkia
                        ViherVahdin käyttäjiä.
                    </p>
                </form>
            )}

            {!settings && error && (
                <p className="error-message" role="alert">
                    {error}
                </p>
            )}
        </section>
    );
}