// Define the Measurement interface to represent the structure of a measurement
export interface Measurement {
    temperature: number;
    airHumidity: number;
    moisture: number;
    rawAdc: number;
    timestamp: Date;
}