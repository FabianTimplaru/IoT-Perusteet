import { Sprout, Bell, Settings } from 'lucide-react';

type DashboardHeaderProps = {
    settingsOpen: boolean;
    onSettingsClick: () => void;
};

export default function DashboardHeader({
    settingsOpen,
    onSettingsClick
}: DashboardHeaderProps) {
    return (
        <header className="dashboard-header">
            <div className="header-brand">
                <Sprout size={32} />
                <h1>ViherVahti</h1>
            </div>

            <div className="header-actions">
                <button type="button" aria-label="Ilmoitukset">
                    <Bell size={24} />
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
    );
}