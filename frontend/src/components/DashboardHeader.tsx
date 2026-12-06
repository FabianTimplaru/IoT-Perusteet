import { Sprout, Bell, Settings } from 'lucide-react';

export default function DashboardHeader() {
    return (
        <header className='dashboard-header'>
            <div className="header-brand">
                <Sprout size={32} />
                <h1>ViherVahti</h1>
            </div>
            <div className="header-actions">
                <button type='button' aria-label='Ilmoitukset'>
                    <Bell size={24} />
                </button>
                <button type='button' aria-label='Asetukset'>
                    <Settings size={24} />
                </button>
            </div>
        </header>
    );
}