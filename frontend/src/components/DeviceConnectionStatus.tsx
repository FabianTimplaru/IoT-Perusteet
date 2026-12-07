import type { DeviceStatus } from "../types/deviceStatus";
import { WifiOff } from "lucide-react";

type DeviceConnectionStatusProps = {
    deviceStatus: DeviceStatus | null;
    streamConnected: boolean;
};

export default function DeviceConnectionStatus({ deviceStatus, streamConnected }: DeviceConnectionStatusProps) {

    const statusText = deviceStatus?.status
        ? deviceStatus.status === "online"
            ? "Laite yhdistetty"
            : "Laite ei ole yhteydessä"
        : "Laitteen tila ei tiedossa";

    const statusClass = deviceStatus?.status ?? "unknown";

    const lastSeenText = deviceStatus?.lastSeen
        ? new Date(deviceStatus.lastSeen).toLocaleString("fi-FI")
        : "—";

    return (
        <div className="device-status">
            <span className={`status-indicator ${statusClass}`}></span>
            <span className="status-text"> {statusText}</span>
            <span className="last-seen">Viimeisin mittaus: {lastSeenText}</span>
            {!streamConnected && <div className="stream-warning"><WifiOff size={32} /> Reaaliaikainen yhteys ei ole käytössä</div>}
        </div>
    );
};