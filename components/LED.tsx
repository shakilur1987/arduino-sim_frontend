'use client';

interface LEDProps {
  on: boolean;
  color?: 'red' | 'green' | 'yellow' | 'blue';
  style?: React.CSSProperties;
}

const COLOR_SCHEMES: Record<
  string,
  {
    bodyOff: string;
    bodyOn: string;
    flangeOff: string;
    flangeOn: string;
    glow: string;
  }
> = {
  red: {
    bodyOff: '#cc2222',
    bodyOn: '#ff3b30',
    flangeOff: '#991111',
    flangeOn: '#cc1111',
    glow: 'rgba(255, 59, 48, 0.85)',
  },
  green: {
    bodyOff: '#1b8a38',
    bodyOn: '#28cd41',
    flangeOff: '#126127',
    flangeOn: '#198033',
    glow: 'rgba(40, 205, 65, 0.85)',
  },
  yellow: {
    bodyOff: '#d99b00',
    bodyOn: '#ffcc00',
    flangeOff: '#9e7000',
    flangeOn: '#cc9100',
    glow: 'rgba(255, 204, 0, 0.85)',
  },
  blue: {
    bodyOff: '#0066cc',
    bodyOn: '#007aff',
    flangeOff: '#004499',
    flangeOn: '#005bb5',
    glow: 'rgba(0, 122, 255, 0.85)',
  },
};

/**
 * Pixel-Perfect Wokwi Official LED Vector
 * - ViewBox: 60 x 75
 * - Cathode (-) Left pin: x = 23 (straight lead)
 * - Anode (+) Right pin: x = 37 (cranked/bent lead matching Wokwi)
 * - Pitch between pin tips = 14 units (matches breadboard pitch exactly)
 * - Pin tips end at bottom (y = 75)
 */
export default function LED({ on, color = 'red', style }: LEDProps) {
  const scheme = COLOR_SCHEMES[color] || COLOR_SCHEMES.red;
  const bodyColor = on ? scheme.bodyOn : scheme.bodyOff;
  const flangeColor = on ? scheme.flangeOn : scheme.flangeOff;
  const filterId = `wokwi-glow-${color}`;

  return (
    <svg
      viewBox="0 0 60 75"
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        overflow: 'visible',
        filter: on
          ? `drop-shadow(0 0 12px ${scheme.glow}) drop-shadow(0 0 24px ${scheme.glow})`
          : 'none',
        transition: 'filter 0.15s ease',
        ...style,
      }}
    >
      <defs>
        <filter id={filterId} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={on ? 4 : 0} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* 1. Metal Leads (Pins) */}
      {/* Cathode (-) Left Pin: Straight pin */}
      <path
        d="M 21.5 45 L 24.5 45 L 24.5 75 L 21.5 75 Z"
        fill="#8e9297"
      />

      {/* Anode (+) Right Pin: Characteristic Wokwi angled bent/cranked pin */}
      <path
        d="M 31 45 L 34 45 L 34 49 L 38.5 59 L 38.5 75 L 35.5 75 L 35.5 61 L 31 51 Z"
        fill="#8e9297"
      />

      {/* 2. Darker Base Flange (Flanged Rim with right-side lip) */}
      <path
        d="M 17 40 C 17 46, 47 46, 47 40 C 47 38, 44 37, 42 37 L 18 37 C 17 37, 17 38, 17 40 Z"
        fill={flangeColor}
      />
      {/* Right bottom flange curve shadow */}
      <path
        d="M 41 37 C 45 37, 47 39, 47 42 C 47 44.5, 44 46, 40 46 C 44 44.5, 45 42, 42 39 Z"
        fill="#000000"
        opacity="0.18"
      />

      {/* 3. Main LED Dome & Body */}
      <path
        d="
          M 17 41
          C 17 44, 43 44, 43 41
          L 43 20
          C 43 9, 17 9, 17 20
          Z
        "
        fill={bodyColor}
        filter={on ? `url(#${filterId})` : undefined}
      />

      {/* 4. Internal faint silhouette inside the translucent body */}
      <path
        d="M 25 36 L 25 31 L 28 27 L 34 27 L 36 36 Z"
        fill="#000000"
        opacity="0.1"
      />

      {/* 5. Left Highlight Gloss Curve (Exact Wokwi shape) */}
      <path
        d="
          M 20 18
          C 20 12, 38 12, 39 16
          C 36 14, 23 14, 22 19
          L 22 38
          C 22 39, 20 39, 20 38
          Z
        "
        fill="#ffffff"
        opacity="0.55"
      />

      {/* 6. Subtle Bottom Curved Rim Highlight */}
      <path
        d="M 19 41.5 C 24 43.5, 36 43.5, 41 41.5"
        stroke="#ffffff"
        strokeWidth="1"
        strokeLinecap="round"
        fill="none"
        opacity="0.35"
      />
    </svg>
  );
}
