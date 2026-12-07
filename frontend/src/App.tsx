import './App.css';
import PlantMoisture from './components/PlantMoisture';
import DashboardHeader from './components/DashboardHeader';
import ClimateMeasurements from './components/ClimateMeasurements';
import MeasurementHistory from './components/MeasurementHistory';
import { useMeasurements } from './hooks/useMeasurements';
import DeviceConnectionStatus from './components/DeviceConnectionStatus';



function App() {
  const {
    measurement,
    deviceStatus,
    loading,
    error,
    streamConnected
  } = useMeasurements();

  return (
    <main className="dashboard">
      <DashboardHeader />
      <DeviceConnectionStatus
        deviceStatus={deviceStatus}
        streamConnected={streamConnected}
      />

      {loading && <p>Ladataan mittaustietoja...</p>}

      {error !== null && <p role="alert">{error}</p>}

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