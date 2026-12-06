import { Thermometer, Droplet } from 'lucide-react';

type ClimateMeasurementsProps = {
    temperature: number | null;
    airHumidity: number | null;
};

export default function ClimateMeasurements({ temperature, airHumidity }: ClimateMeasurementsProps) {
    return (
        <div className="climate-measurements">
            <div className="measurement">
                <Thermometer className='temperature-icon' />
                <span className="measurement-label">Lämpötila</span>
                <span>{temperature === null ? '—' : `${temperature.toFixed(1)} °C`}</span>
            </div>
            <div className="measurement">
                <Droplet className='humidity-icon' />
                <span className="measurement-label">Ilmankosteus</span>
                <span>{airHumidity === null ? '—' : `${airHumidity.toFixed(1)} %`}</span>
            </div>
        </div>
    );
}