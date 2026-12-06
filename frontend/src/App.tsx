import './App.css';
import PlantMoisture from './components/PlantMoisture';
import DashboardHeader from './components/DashboardHeader';
import type { Measurement } from './types/measurement';
import ClimateMeasurements from './components/ClimateMeasurements';
import MeasurementHistory from './components/MeasurementHistory';

function App() {
  const measurement: Measurement = {
    moisture: 35,
    temperature: 25,
    airHumidity: 27,
    timestamp: new Date().toISOString()
  };
  return (
    <main className="dashboard">
      <DashboardHeader />

      <section className="measurement-overview">
        <PlantMoisture moisture={measurement.moisture} />
        <ClimateMeasurements
          temperature={measurement.temperature}
          airHumidity={measurement.airHumidity}
        />
      </section>

      <MeasurementHistory />
    </main>
  );
}

export default App;