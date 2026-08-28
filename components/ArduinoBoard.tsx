'use client';

import { useEffect, useState } from 'react';

interface ArduinoBoardProps {
  pin13On: boolean;
  powerOn?: boolean;
  txActive?: boolean;
  rxActive?: boolean;
}

const LED_POSITIONS = {
  pin13: { left: '45.86%', top: '25.22%' },
  power: { left: '84.99%', top: '33.33%' },
  tx: { left: '45.83%', top: '33.16%' },
  rx: { left: '45.83%', top: '37.03%' },
};

function LedDot({
  left,
  top,
  on,
  color,
}: {
  left: string;
  top: string;
  on: boolean;
  color: string;
}) {
  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        transform: 'translate(-50%, -50%)',
        width: '2.6%',
        aspectRatio: '1 / 1',
        borderRadius: '50%',
        background: on ? color : 'transparent',
        boxShadow: on ? `0 0 6px 2px ${color}` : 'none',
        opacity: on ? 0.95 : 0,
        transition: 'opacity 0.12s ease, box-shadow 0.12s ease',
        pointerEvents: 'none',
      }}
    />
  );
}

export default function ArduinoBoard({
  pin13On,
  powerOn = true,
  txActive = false,
  rxActive = false,
}: ArduinoBoardProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch('/arduino-uno.svg')
      .then((res) => res.text())
      .then((txt) => {
        setSvgMarkup(txt);
        setLoaded(true);
      })
      .catch((err) => console.error('Arduino SVG load failed:', err));
  }, []);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: 540,
        aspectRatio: '285.2 / 209', // Maintains exact dimensions while loading
      }}
    >
      {/* Static board artwork */}
      <div
        dangerouslySetInnerHTML={{ __html: svgMarkup }}
        style={{ width: '100%', height: '100%', display: 'block', lineHeight: 0 }}
      />

      {/* Dynamic LED overlays - only show after SVG is loaded */}
      {loaded && (
        <>
          <LedDot {...LED_POSITIONS.pin13} on={pin13On} color="#ffcc00" />
          <LedDot {...LED_POSITIONS.power} on={powerOn} color="#33ff66" />
          <LedDot {...LED_POSITIONS.tx} on={txActive} color="#ff5533" />
          <LedDot {...LED_POSITIONS.rx} on={rxActive} color="#ff5533" />
        </>
      )}
    </div>
  );
}
