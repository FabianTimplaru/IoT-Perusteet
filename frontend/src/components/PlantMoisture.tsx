type PlantMoistureProps = {
    moisture: number | null;
};

export default function PlantMoisture({ moisture }: PlantMoistureProps) {
    const moistureLevel = Math.min(100, Math.max(0, moisture ?? 0));
    const fillHeight = (moistureLevel / 100) * 84.5;

    return (
        <div className="plant-moisture">
            <svg
                viewBox="0 -5 200 250"
                role="img"
                aria-label={
                    moisture === null
                        ? 'Mullan kosteustietoa ei ole saatavilla'
                        : `Mullan kosteus ${moisture.toFixed(1)} prosenttia`
                }
            >

                {/* Flowerpot clipping area */}
                <defs>
                    <clipPath id="potClip">
                        <path d="M29 142 L44 218 Q100 235 156 218 L171 142 Z" />
                    </clipPath>
                </defs>

                {/* Stem */}
                <path
                    d="M100 132 Q92 80 100 44"
                    fill="none"
                    stroke="#438853"
                    strokeWidth={7}
                    strokeLinecap="round"
                />

                {/* Left leaf */}
                <path
                    d="M98 98 Q46 107 24 65 Q70 45 98 98 Z"
                    fill="#78AE72"
                />

                {/* Right leaf */}
                <path
                    d="M98 80 Q126 26 174 49 Q160 98 98 80 Z"
                    fill="#438853"
                />

                {/* Flower petals */}
                {Array.from({ length: 10 }, (_, i) => (
                    <ellipse
                        key={i}
                        cx={100}
                        cy={15}
                        rx={12}
                        ry={17}
                        fill="#EAC455"
                        transform={`rotate(${i * 36} 100 43)`}
                    />
                ))}

                {/* Flower centre */}
                <circle
                    cx={100}
                    cy={43}
                    r={20}
                    fill="#8A6038"
                />

                {/* Flowerpot body */}
                <path
                    d="M29 142 L44 218 Q100 235 156 218 L171 142 Z"
                    fill="#E9D7C2"
                    stroke="#B79470"
                    strokeWidth={2}
                />

                {/* Dynamic moisture fill */}
                <rect
                    x={20}
                    y={226.5 - fillHeight}
                    width={160}
                    height={fillHeight}
                    fill="#926A4C"
                    clipPath="url(#potClip)"
                />

                {/* Flowerpot rim */}
                <rect
                    x={20}
                    y={126}
                    width={160}
                    height={19}
                    rx={6}
                    fill="#B98A63"
                />

                {/* Percentage background */}
                <rect
                    x={56}
                    y={157}
                    width={88}
                    height={43}
                    rx={9}
                    fill="#FFF9EF"
                />

                {/* Moisture percentage */}
                <text
                    x={100}
                    y={185}
                    textAnchor="middle"
                    fontSize={23}
                    fontWeight="bold"
                    fill="#704C33"
                >
                    {moisture !== null ? `${moisture.toFixed(1)}%` : '—'}
                </text>

            </svg>
            <p>Mullan kosteus</p>
        </div>
    );
}