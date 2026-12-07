import './App.css';
import { useState } from 'react';
import PlantMoisture from './components/PlantMoisture';
import DashboardHeader from './components/DashboardHeader';
import ClimateMeasurements from './components/ClimateMeasurements';
import MeasurementHistory from './components/MeasurementHistory';
import { useMeasurements } from './hooks/useMeasurements';
import DeviceConnectionStatus from './components/DeviceConnectionStatus';
import SettingsPanel from './components/SettingsPanel';

function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);

  const {
    measurement,
    deviceStatus,
    loading,
    error,
    streamConnected
  } = useMeasurements();

  return (
    <main className="dashboard">
      <DashboardHeader
        settingsOpen={settingsOpen}
        onSettingsClick={() =>
          setSettingsOpen(previous => !previous)
        }
      />

      <DeviceConnectionStatus
        deviceStatus={deviceStatus}
        streamConnected={streamConnected}
      />

      {settingsOpen && (
        <SettingsPanel
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {loading && <p>Ladataan mittaustietoja...</p>}

      {error !== null && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      <section className="measurement-overview">
        <PlantMoisture
          moisture={measurement?.moisture ?? null}
        />

        <ClimateMeasurements
          temperature={measurement?.temperature ?? null}
          airHumidity={measurement?.airHumidity ?? null}
        />
      </section>

      <MeasurementHistory
        latestTimestamp={measurement?.timestamp ?? null}
      />
    </main>
  );
}

export default App;