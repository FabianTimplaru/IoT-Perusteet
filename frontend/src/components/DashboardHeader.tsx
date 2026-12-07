import {
    Sprout,
    Bell,
    BellOff,
    Settings,
    LoaderCircle
} from 'lucide-react';

import { usePushNotifications } from '../hooks/usePushNotifications';

type DashboardHeaderProps = {
    settingsOpen: boolean;
    onSettingsClick: () => void;
};

export default function DashboardHeader({
    settingsOpen,
    onSettingsClick
}: DashboardHeaderProps) {

    const {
        subscribed,
        loading,
        busy,
        supported,
        available,
        error,
        toggleNotifications
    } = usePushNotifications();

    const notificationLabel = subscribed
        ? 'Poista ilmoitukset käytöstä'
        : 'Ota ilmoitukset käyttöön';

    return (
        <>
            <header className="dashboard-header">
                <div className="header-brand">
                    <Sprout size={32} />
                    <h1>ViherVahti</h1>
                </div>

                <div className="header-actions">
                    <button
                        type="button"
                        className={
                            `notification-button ${subscribed ? 'active' : ''
                            }`
                        }
                        aria-label={notificationLabel}
                        aria-pressed={subscribed}
                        title={
                            supported
                                ? notificationLabel
                                : 'Selain ei tue ilmoituksia'
                        }
                        disabled={
                            loading ||
                            busy ||
                            !supported ||
                            !available
                        }
                        onClick={() => void toggleNotifications()}
                    >
                        {loading || busy
                            ? <LoaderCircle
                                size={24}
                                className="loading-icon"
                            />
                            : subscribed
                                ? <Bell size={24} />
                                : <BellOff size={24} />
                        }
                    </button>

                    <button
                        type="button"
                        aria-label="Asetukset"
                        aria-expanded={settingsOpen}
                        onClick={onSettingsClick}
                    >
                        <Settings size={24} />
                    </button>
                </div>
            </header>

            {!supported && (
                <p className="notification-info">
                    Selain ei tue push-ilmoituksia tässä ympäristössä.
                </p>
            )}

            {error && (
                <p className="error-message" role="alert">
                    {error}
                </p>
            )}
        </>
    );
}