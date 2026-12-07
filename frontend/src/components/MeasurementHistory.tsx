import { useState, useEffect } from 'react';
import { Chart } from 'react-google-charts';
import { getMeasurements } from '../services/measurement.service';
import type { Measurement } from '../types/measurement';
import type { MeasurementRange } from '../types/measurementRange';
import type { MeasurementMetric } from '../types/measurementMetric';
import type { MetricConfig } from '../types/metricConfig';

type MeasurementHistoryProps = {
    latestTimestamp: string | null;
};

const metricConfig: Record<MeasurementMetric, MetricConfig> = {
    moisture: {
        label: 'Mullan kosteus',
        unit: '%',
        color: '#397B4E'
    },
    temperature: {
        label: 'Lämpötila',
        unit: '°C',
        color: '#D18447'
    },
    airHumidity: {
        label: 'Ilmankosteus',
        unit: '%',
        color: '#438AC1'
    }
};

const rangeFormats: Record<MeasurementRange, string> = {
    hour: 'HH:mm',
    day: 'HH:mm',
    week: 'dd.MM.',
    month: 'dd.MM.',
    year: 'MM.yyyy'
};

const refreshIntervals: Record<MeasurementRange, number> = {
    hour: 60_000,
    day: 5 * 60_000,
    week: 30 * 60_000,
    month: 2 * 60 * 60_000,
    year: 24 * 60 * 60_000
};

export default function MeasurementHistory({ latestTimestamp }: MeasurementHistoryProps) {
    const [measurements, setMeasurements] = useState<Measurement[]>([]);
    const [metric, setMetric] = useState<MeasurementMetric>('moisture');
    const [range, setRange] = useState<MeasurementRange>('day');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isMobile, setIsMobile] = useState(
        () => window.matchMedia('(max-width: 600px)').matches
    );

    const selectedMetric = metricConfig[metric];
    const selectedRange = rangeFormats[range];
    const refreshKey = latestTimestamp === null
        ? null
        : Math.floor(
            new Date(latestTimestamp).getTime() /
            refreshIntervals[range]
        );
    const chartData = [
        [
            { type: 'datetime', label: 'Aika' },
            { type: 'number', label: selectedMetric.label }
        ],
        ...measurements.map((measurement) => [
            new Date(measurement.timestamp),
            measurement[metric]
        ])
    ];

    const chartOptions = {
        legend: {
            position: "none"
        },

        colors: [selectedMetric.color],
        backgroundColor: "transparent",
        lineWidth: 2,
        pointSize: measurements.length > 100 ? 0 : 3,

        chartArea: {
            left: isMobile ? 35 : 60,
            right: 12,
            top: 20,
            bottom: 40
        },

        hAxis: {
            format: selectedRange,
            textStyle: {
                fontSize: 11,
                color: "#53675A"
            }
        },

        vAxis: {
            format: `0.##'${isMobile ? '\n' : ' '}${selectedMetric.unit}'`,
            textPosition: "out",

            textStyle: {
                fontSize: 11,
                color: "#53675A"
            },

            viewWindow: metric === 'temperature'
                ? undefined
                : {
                    min: 0,
                    max: 100
                }
        }
    };

    useEffect(() => {
        let ignore: boolean = false;
        async function fetchMeasurements() {
            try {
                const data = await getMeasurements(range);
                if (!ignore) {
                    setMeasurements(data);
                    setError(null);
                }
            } catch {
                if (!ignore) {
                    setError("Mittaushistorian lataaminen epäonnistui.");
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        }
        fetchMeasurements();
        return () => {
            ignore = true;
        };
    }, [range, refreshKey]);

    useEffect(() => {
        const mediaQuery = window.matchMedia('(max-width: 600px)');

        function handleChange(event: MediaQueryListEvent) {
            setIsMobile(event.matches);
        }

        mediaQuery.addEventListener('change', handleChange);

        return () => {
            mediaQuery.removeEventListener('change', handleChange);
        };
    }, []);

    return (
        <div className="measurement-history">
            <h2>Mittaushistoria</h2>
            <div className="history-controls">
                <select
                    className="metric"
                    aria-label='Mittaustyyppi'
                    onChange={(event) =>
                        setMetric(event.target.value as MeasurementMetric)
                    }
                    value={metric}>
                    <option value="moisture">Mullan kosteus</option>
                    <option value="temperature">Lämpötila</option>
                    <option value="airHumidity">Ilmankosteus</option>
                </select>
                <select
                    className="range"
                    aria-label='Aikaväli'
                    onChange={(event) => {
                        setLoading(true);
                        setError(null);
                        setMeasurements([]);
                        setRange(event.target.value as MeasurementRange);
                    }}
                    value={range}>
                    <option value="hour">Tunti</option>
                    <option value="day">Vuorokausi</option>
                    <option value="week">Viikko</option>
                    <option value="month">Kuukausi</option>
                    <option value="year">Vuosi</option>
                </select>
            </div>
            {error && (
                <div className="error-message" role="alert">
                    {error}
                </div>
            )}

            {loading ? (
                <p>Ladataan mittaushistoriaa...</p>
            ) : measurements.length > 0 ? (
                <Chart
                    chartType="LineChart"
                    width="100%"
                    height="320px"
                    data={chartData}
                    options={chartOptions}
                    chartLanguage="fi"
                    loader={<p>Ladataan kuvaajaa...</p>}
                />
            ) : !error ? (
                <p>Ei mittaustietoja valitulla aikavälillä.</p>
            ) : null}
        </div >
    );
};