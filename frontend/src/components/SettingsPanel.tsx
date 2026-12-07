import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { X, Save } from 'lucide-react';
import type { Settings } from '../types/settings';
import { getSettings, updateSettings } from '../services/settings.service';
import { ApiError } from '../services/api.service';

type SettingsPanelProps = {
    onClose: () => void;
};

export default function SettingsPanel({ onClose }: SettingsPanelProps) {
    const [settings, setSettings] = useState<Settings | null>(null);
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    useEffect(() => {
        let ignore = false;

        async function fetchSettings() {
            try {
                const data = await getSettings();

                if (!ignore) {
                    setSettings(data);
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

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!settings || !password || saving) {
            return;
        }

        setSaving(true);
        setError(null);
        setSuccess(null);

        try {
            const updatedSettings = await updateSettings(
                settings,
                password
            );

            setSettings(updatedSettings);
            setPassword('');
            setSuccess('Asetukset tallennettu onnistuneesti.');
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                setError('Virheellinen salasana.');
            } else {
                setError('Asetusten tallentaminen epäonnistui.');
            }
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="settings-panel" id="settings-panel">
            <div className="settings-header">
                <h2>Asetukset</h2>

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

            <p className="settings-description">
                Asetukset koskevat kaikkia ViherVahdin käyttäjiä.
            </p>

            {loading && <p>Ladataan asetuksia...</p>}

            {settings !== null && (
                <form
                    className="settings-form"
                    onSubmit={handleSubmit}
                    onChange={() => setSuccess(null)}
                >
                    <fieldset disabled={saving}>
                        <legend>Kastelumuistutukset</legend>

                        <div className="settings-field">
                            <label htmlFor="moisture-threshold">
                                Mullan kosteuden alaraja
                            </label>

                            <div className="threshold-control">
                                <input
                                    id="moisture-threshold"
                                    type="range"
                                    min={10}
                                    max={50}
                                    step={1}
                                    value={settings.minMoistureThreshold}
                                    onChange={(event) =>
                                        setSettings({
                                            ...settings,
                                            minMoistureThreshold:
                                                Number(event.target.value)
                                        })
                                    }
                                />

                                <output htmlFor="moisture-threshold">
                                    {settings.minMoistureThreshold} %
                                </output>
                            </div>
                        </div>

                        <label className="settings-toggle">
                            <span>Kastelumuistutukset käytössä</span>

                            <input
                                type="checkbox"
                                checked={settings.moistureWarningEnabled}
                                onChange={(event) =>
                                    setSettings({
                                        ...settings,
                                        moistureWarningEnabled:
                                            event.target.checked
                                    })
                                }
                            />
                        </label>
                    </fieldset>

                    <fieldset disabled={saving}>
                        <legend>Tilanneraportit</legend>

                        <label className="settings-toggle">
                            <span>Tilanneraportit käytössä</span>

                            <input
                                type="checkbox"
                                checked={settings.statusNotificationEnabled}
                                onChange={(event) =>
                                    setSettings({
                                        ...settings,
                                        statusNotificationEnabled:
                                            event.target.checked
                                    })
                                }
                            />
                        </label>

                        <div className="settings-field">
                            <label htmlFor="notification-interval">
                                Raportointiväli
                            </label>

                            <select
                                id="notification-interval"
                                value={settings.statusNotificationInterval}
                                disabled={!settings.statusNotificationEnabled}
                                onChange={(event) =>
                                    setSettings({
                                        ...settings,
                                        statusNotificationInterval:
                                            Number(event.target.value) as
                                            Settings['statusNotificationInterval']
                                    })
                                }
                            >
                                <option value={1}>1 tunti</option>
                                <option value={6}>6 tuntia</option>
                                <option value={12}>12 tuntia</option>
                                <option value={24}>24 tuntia</option>
                            </select>
                        </div>
                    </fieldset>

                    <div className="settings-field">
                        <label htmlFor="settings-password">
                            Asetusten salasana
                        </label>

                        <input
                            id="settings-password"
                            type="password"
                            value={password}
                            placeholder="Syötä salasana"
                            autoComplete="off"
                            required
                            disabled={saving}
                            onChange={(event) =>
                                setPassword(event.target.value)
                            }
                        />
                    </div>

                    <button
                        type="submit"
                        className="primary-button"
                        disabled={saving || !password}
                    >
                        <Save size={18} />
                        {saving ? 'Tallennetaan...' : 'Tallenna asetukset'}
                    </button>
                </form>
            )}

            {error && (
                <p className="error-message" role="alert">
                    {error}
                </p>
            )}

            {success && (
                <p className="success-message" role="status">
                    {success}
                </p>
            )}
        </section>
    );
}