'use client';

import { useEffect, useState, useRef } from 'react';
import { HOLE_POSITIONS } from './holePositions';

export { HOLE_POSITIONS };

interface BreadboardProps {
  children?: React.ReactNode;
  boardRef?: React.Ref<HTMLDivElement>;
  highlightHoles?: string[];
  cathodeHole?: string;
  anodeHole?: string;
}

export default function Breadboard({
  children,
  boardRef,
  highlightHoles = [],
  cathodeHole,
  anodeHole,
}: BreadboardProps) {
  const [svgMarkup, setSvgMarkup] = useState('');
  const [loaded, setLoaded] = useState(false);
  const internalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/breadboard.svg')
      .then((res) => res.text())
      .then((txt) => {
        setSvgMarkup(txt);
        setLoaded(true);
      })
      .catch((err) => console.error('Breadboard SVG load failed:', err));
  }, []);

  return (
    <div
      ref={boardRef || internalRef}
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: 950,
        margin: '0 auto',
        aspectRatio: '952 / 304', // Keeps aspect ratio constant so components don't collapse
      }}
    >
      {/* Static breadboard background */}
      <div
        dangerouslySetInnerHTML={{ __html: svgMarkup }}
        style={{ width: '100%', height: '100%', display: 'block', lineHeight: 0 }}
      />

      {/* Dynamic Pin Socket Highlights - Compact & Clean Wokwi style */}
      {loaded && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
          }}
        >
          {/* Active Cathode (-) Pin Socket Highlight */}
          {cathodeHole && HOLE_POSITIONS[cathodeHole] && (
            <div
              style={{
                position: 'absolute',
                left: `${HOLE_POSITIONS[cathodeHole].leftPct}%`,
                top: `${HOLE_POSITIONS[cathodeHole].topPct}%`,
                transform: 'translate(-50%, -50%)',
                width: '7.6px',
                height: '7.6px',
                borderRadius: '1.5px',
                background: '#3b82f6',
                boxShadow: '0 0 5px #3b82f6, 0 0 10px rgba(59, 130, 246, 0.6)',
                border: '1px solid #93c5fd',
                zIndex: 5,
              }}
            />
          )}

          {/* Active Anode (+) Pin Socket Highlight */}
          {anodeHole && HOLE_POSITIONS[anodeHole] && (
            <div
              style={{
                position: 'absolute',
                left: `${HOLE_POSITIONS[anodeHole].leftPct}%`,
                top: `${HOLE_POSITIONS[anodeHole].topPct}%`,
                transform: 'translate(-50%, -50%)',
                width: '7.6px',
                height: '7.6px',
                borderRadius: '1.5px',
                background: '#ef4444',
                boxShadow: '0 0 5px #ef4444, 0 0 10px rgba(239, 68, 68, 0.6)',
                border: '1px solid #fca5a5',
                zIndex: 5,
              }}
            />
          )}

          {/* Other custom highlighted holes */}
          {highlightHoles.map((hid) => {
            const pos = HOLE_POSITIONS[hid];
            if (!pos || hid === cathodeHole || hid === anodeHole) return null;
            return (
              <div
                key={hid}
                style={{
                  position: 'absolute',
                  left: `${pos.leftPct}%`,
                  top: `${pos.topPct}%`,
                  transform: 'translate(-50%, -50%)',
                  width: '7.6px',
                  height: '7.6px',
                  borderRadius: '1.5px',
                  background: '#22c55e',
                  boxShadow: '0 0 5px #22c55e',
                  border: '1px solid #86efac',
                }}
              />
            );
          })}
        </div>
      )}

      {/* Overlay container for draggable components */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'auto',
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function PlacedOnHole({
  holeId,
  children,
  offsetXPct = 0,
  offsetYPct = 0,
}: {
  holeId: string;
  children: React.ReactNode;
  offsetXPct?: number;
  offsetYPct?: number;
}) {
  const pos = HOLE_POSITIONS[holeId];

  if (!pos) {
    console.warn(`Hole id "${holeId}" পাওয়া যায়নি HOLE_POSITIONS-এ`);
    return null;
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: `${pos.leftPct + offsetXPct}%`,
        top: `${pos.topPct + offsetYPct}%`,
        transform: 'translate(-50%, -50%)',
      }}
    >
      {children}
    </div>
  );
}
