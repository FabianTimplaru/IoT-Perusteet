type PlantMoistureProps = {
    moisture: number | null;
};

export default function PlantMoisture({ moisture }: PlantMoistureProps) {
    const moistureLevel = Math.min(100, Math.max(0, moisture ?? 0));
    const fillHeight = (moistureLevel / 100) * 84.5;
    const fillY = 226.5 - fillHeight;
    const moistureText = moisture !== null ? `${moisture.toFixed(1)}%` : '—';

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
                <defs>
                    <clipPath id="potClip">
                        <path d="M29 142 L44 218 Q100 235 156 218 L171 142 Z" />
                    </clipPath>

                    {/* Used to recolor the percentage text based on fill level */}
                    <clipPath id="textFillClip">
                        <rect
                            x="0"
                            y={fillY}
                            width="200"
                            height={fillHeight}
                        />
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
                    y={fillY}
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

                {/* Base text: dark when on dry/light area */}
                <text
                    x={100}
                    y={187}
                    textAnchor="middle"
                    fontSize={24}
                    fontWeight="800"
                    fill="#7A5438"
                >
                    {moistureText}
                </text>

                {/* Overlay text: light when fill rises behind it */}
                <text
                    x={100}
                    y={187}
                    textAnchor="middle"
                    fontSize={24}
                    fontWeight="800"
                    fill="#F6E9D8"
                    clipPath="url(#textFillClip)"
                >
                    {moistureText}
                </text>
            </svg>

            <p>Mullan kosteus</p>
        </div>
    );
}