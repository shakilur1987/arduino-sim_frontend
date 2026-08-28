'use client';

import { useMemo, useState } from 'react';

type PartType = 'led' | 'resistor' | 'button' | 'wire';

type PlacedPart = {
  id: string;
  type: PartType;
  x: number;
  y: number;
  rotation: number;
};

interface CircuitWorkbenchProps {
  pin13On: boolean;
}

const PALETTE: { type: PartType; label: string; color: string }[] = [
  { type: 'led', label: 'LED', color: '#ef4444' },
  { type: 'resistor', label: 'Resistor', color: '#facc15' },
  { type: 'button', label: 'Button', color: '#64748b' },
  { type: 'wire', label: 'Wire', color: '#f97316' },
];

function PartPreview({ type, active = false }: { type: PartType; active?: boolean }) {
  if (type === 'led') {
    return (
      <div style={{ position: 'relative', width: 46, height: 74 }}>
        <div
          style={{
            position: 'absolute',
            left: 8,
            top: 0,
            width: 30,
            height: 36,
            borderRadius: '18px 18px 10px 10px',
            background: active ? '#ef4444' : 'rgba(239,68,68,0.35)',
            border: '2px solid #991b1b',
            boxShadow: active ? '0 0 22px 8px rgba(239,68,68,0.45)' : 'none',
          }}
        />
        <div style={{ position: 'absolute', left: 17, top: 36, width: 3, height: 34, background: '#94a3b8' }} />
        <div style={{ position: 'absolute', left: 29, top: 36, width: 3, height: 34, background: '#94a3b8' }} />
      </div>
    );
  }

  if (type === 'resistor') {
    return (
      <svg width="86" height="32" viewBox="0 0 86 32">
        <line x1="0" y1="16" x2="18" y2="16" stroke="#64748b" strokeWidth="3" />
        <rect x="18" y="7" width="50" height="18" rx="9" fill="#facc15" stroke="#a16207" />
        <line x1="68" y1="16" x2="86" y2="16" stroke="#64748b" strokeWidth="3" />
        <line x1="31" y1="8" x2="31" y2="24" stroke="#7c2d12" strokeWidth="3" />
        <line x1="42" y1="8" x2="42" y2="24" stroke="#111827" strokeWidth="3" />
        <line x1="53" y1="8" x2="53" y2="24" stroke="#dc2626" strokeWidth="3" />
      </svg>
    );
  }

  if (type === 'button') {
    return (
      <div style={{ position: 'relative', width: 70, height: 54 }}>
        <div style={{ position: 'absolute', left: 8, top: 12, width: 54, height: 34, borderRadius: 8, background: '#e2e8f0', border: '2px solid #64748b' }} />
        <div style={{ position: 'absolute', left: 22, top: 3, width: 26, height: 20, borderRadius: 999, background: '#475569' }} />
        <div style={{ position: 'absolute', left: 3, top: 20, width: 12, height: 4, background: '#94a3b8' }} />
        <div style={{ position: 'absolute', right: 3, top: 20, width: 12, height: 4, background: '#94a3b8' }} />
        <div style={{ position: 'absolute', left: 3, top: 38, width: 12, height: 4, background: '#94a3b8' }} />
        <div style={{ position: 'absolute', right: 3, top: 38, width: 12, height: 4, background: '#94a3b8' }} />
      </div>
    );
  }

  return (
    <svg width="96" height="36" viewBox="0 0 96 36">
      <path d="M 4 26 C 24 4, 64 4, 92 26" fill="none" stroke="#f97316" strokeWidth="5" strokeLinecap="round" />
      <circle cx="4" cy="26" r="4" fill="#ea580c" />
      <circle cx="92" cy="26" r="4" fill="#ea580c" />
    </svg>
  );
}

function BreadboardHoles() {
  const holes = [];

  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 30; col++) {
      const middleGap = col === 14 || col === 15;
      holes.push(
        <div
          key={`${row}-${col}`}
          title={`row ${row + 1}, col ${col + 1}`}
          style={{
            width: 7,
            height: 7,
            borderRadius: 999,
            background: middleGap ? 'transparent' : '#cbd5e1',
            boxShadow: middleGap ? 'none' : 'inset 0 1px 1px rgba(15,23,42,0.25)',
          }}
        />
      );
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: 25,
        right: 25,
        top: 54,
        display: 'grid',
        gridTemplateColumns: 'repeat(30, 1fr)',
        gap: 7,
      }}
    >
      {holes}
    </div>
  );
}

function BreadboardBase() {
  return (
    <div
      style={{
        position: 'absolute',
        left: 180,
        top: 85,
        width: 520,
        height: 230,
        borderRadius: 18,
        background: '#ffffff',
        border: '1px solid #cbd5e1',
        boxShadow: '0 16px 35px rgba(15,23,42,0.10), inset 0 0 0 3px #f8fafc',
      }}
    >
      <div style={{ position: 'absolute', left: 0, right: 0, top: 24, height: 4, background: '#ef4444' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 24, height: 4, background: '#2563eb' }} />
      <div style={{ position: 'absolute', left: 18, top: 8, fontSize: 11, color: '#ef4444', fontWeight: 800 }}>+</div>
      <div style={{ position: 'absolute', left: 18, bottom: 7, fontSize: 11, color: '#2563eb', fontWeight: 800 }}>−</div>
      <div style={{ position: 'absolute', left: 252, top: 42, bottom: 42, width: 12, borderRadius: 999, background: '#f1f5f9' }} />
      <BreadboardHoles />
    </div>
  );
}

function PlacedComponent({
  part,
  pin13On,
  selected,
  onSelect,
  onDragStart,
  onRotate,
  onDelete,
}: {
  part: PlacedPart;
  pin13On: boolean;
  selected: boolean;
  onSelect: () => void;
  onDragStart: (event: React.MouseEvent<HTMLDivElement>, id: string) => void;
  onRotate: () => void;
  onDelete: () => void;
}) {
  const isLedActive = part.type === 'led' && pin13On;

  return (
    <div
      onMouseDown={(event) => onDragStart(event, part.id)}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
      style={{
        position: 'absolute',
        left: part.x,
        top: part.y,
        transform: `rotate(${part.rotation}deg)`,
        transformOrigin: 'center',
        cursor: 'grab',
        padding: 4,
        borderRadius: 10,
        outline: selected ? '2px solid #14b8a6' : '2px solid transparent',
        background: selected ? 'rgba(20,184,166,0.08)' : 'transparent',
        userSelect: 'none',
      }}
    >
      <PartPreview type={part.type} active={isLedActive} />

      {selected && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: -34,
            display: 'flex',
            gap: 6,
            transform: `rotate(${-part.rotation}deg)`,
          }}
        >
          <button
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onRotate();
            }}
            style={miniButtonStyle}
          >
            rotate
          </button>
          <button
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            style={{ ...miniButtonStyle, background: '#ef4444' }}
          >
            delete
          </button>
        </div>
      )}
    </div>
  );
}

const miniButtonStyle: React.CSSProperties = {
  border: 0,
  borderRadius: 6,
  padding: '5px 7px',
  background: '#0f172a',
  color: 'white',
  fontSize: 11,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

export default function CircuitWorkbench({ pin13On }: CircuitWorkbenchProps) {
  const [parts, setParts] = useState<PlacedPart[]>([
    { id: 'demo-wire-d13', type: 'wire', x: 72, y: 118, rotation: 8 },
    { id: 'demo-resistor', type: 'resistor', x: 310, y: 144, rotation: 0 },
    { id: 'demo-led', type: 'led', x: 430, y: 118, rotation: 0 },
    { id: 'demo-wire-gnd', type: 'wire', x: 470, y: 222, rotation: 185 },
  ]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draggingType, setDraggingType] = useState<PartType | null>(null);

  const selectedPart = useMemo(() => parts.find((part) => part.id === selectedId), [parts, selectedId]);

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();

    const type = event.dataTransfer.getData('part-type') as PartType;
    if (!type) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const nextPart: PlacedPart = {
      id: `${type}-${Date.now()}`,
      type,
      x: event.clientX - rect.left - 35,
      y: event.clientY - rect.top - 25,
      rotation: 0,
    };

    setParts((prev) => [...prev, nextPart]);
    setSelectedId(nextPart.id);
    setDraggingType(null);
  }

  function movePart(event: React.MouseEvent<HTMLDivElement>, id: string) {
    event.preventDefault();
    event.stopPropagation();

    const startX = event.clientX;
    const startY = event.clientY;
    const startPart = parts.find((part) => part.id === id);
    if (!startPart) return;

    setSelectedId(id);

    function onMove(moveEvent: MouseEvent) {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;

      setParts((prev) =>
        prev.map((part) =>
          part.id === id
            ? {
                ...part,
                x: Math.max(4, Math.min(790, (startPart?.x ?? 0) + dx)),
                y: Math.max(4, Math.min(385, (startPart?.y ?? 0) + dy)),
              }
            : part
        )
      );
    }

    function onUp() {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    }

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  function rotateSelected(id: string) {
    setParts((prev) =>
      prev.map((part) =>
        part.id === id
          ? {
              ...part,
              rotation: (part.rotation + 45) % 360,
            }
          : part
      )
    );
  }

  function deleteSelected(id: string) {
    setParts((prev) => prev.filter((part) => part.id !== id));
    setSelectedId(null);
  }

  function resetDemoCircuit() {
    setParts([
      { id: 'demo-wire-d13', type: 'wire', x: 72, y: 118, rotation: 8 },
      { id: 'demo-resistor', type: 'resistor', x: 310, y: 144, rotation: 0 },
      { id: 'demo-led', type: 'led', x: 430, y: 118, rotation: 0 },
      { id: 'demo-wire-gnd', type: 'wire', x: 470, y: 222, rotation: 185 },
    ]);
    setSelectedId(null);
  }

  return (
    <div
      style={{
        borderRadius: 18,
        overflow: 'hidden',
        border: '1px solid #dbeafe',
        background: '#f8fafc',
      }}
    >
      <div
        style={{
          display: 'flex',
          gap: 10,
          alignItems: 'center',
          padding: 12,
          background: '#eff6ff',
          borderBottom: '1px solid #dbeafe',
        }}
      >
        <b style={{ marginRight: 6 }}>Drag Components:</b>

        {PALETTE.map((item) => (
          <div
            key={item.type}
            draggable
            onDragStart={(event) => {
              event.dataTransfer.setData('part-type', item.type);
              setDraggingType(item.type);
            }}
            onDragEnd={() => setDraggingType(null)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              padding: '7px 10px',
              borderRadius: 10,
              background: draggingType === item.type ? '#dbeafe' : 'white',
              border: '1px solid #bfdbfe',
              cursor: 'grab',
              fontWeight: 700,
              fontSize: 13,
            }}
          >
            <span style={{ width: 11, height: 11, borderRadius: 999, background: item.color }} />
            {item.label}
          </div>
        ))}

        <button onClick={resetDemoCircuit} style={{ marginLeft: 'auto', ...miniButtonStyle, background: '#2563eb' }}>
          reset demo
        </button>
      </div>

      <div
        onClick={() => setSelectedId(null)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        style={{
          position: 'relative',
          height: 420,
          background:
            'linear-gradient(rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.18) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 18,
            top: 32,
            width: 118,
            borderRadius: 14,
            background: '#0f766e',
            color: 'white',
            padding: 12,
            boxShadow: '0 12px 25px rgba(15,23,42,0.18)',
          }}
        >
          <div style={{ fontWeight: 900 }}>Arduino Pins</div>
          <div style={{ marginTop: 10, fontSize: 13 }}>
            <div style={{ padding: 7, borderRadius: 8, background: pin13On ? '#22c55e' : '#334155', marginBottom: 7 }}>
              D13 / PB5: {pin13On ? 'HIGH' : 'LOW'}
            </div>
            <div style={{ padding: 7, borderRadius: 8, background: '#1e293b' }}>GND</div>
          </div>
        </div>

        <BreadboardBase />

        <svg width="100%" height="420" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <path d="M 136 94 C 205 60, 270 58, 330 150" fill="none" stroke="#f97316" strokeWidth="5" strokeLinecap="round" />
          <path d="M 136 174 C 240 350, 420 350, 515 280" fill="none" stroke="#2563eb" strokeWidth="5" strokeLinecap="round" />
          <text x="150" y="78" fontSize="12" fill="#9a3412" fontWeight="700">
            D13 signal
          </text>
          <text x="150" y="198" fontSize="12" fill="#1d4ed8" fontWeight="700">
            Ground return
          </text>
        </svg>

        {parts.map((part) => (
          <PlacedComponent
            key={part.id}
            part={part}
            pin13On={pin13On}
            selected={part.id === selectedId}
            onSelect={() => setSelectedId(part.id)}
            onDragStart={movePart}
            onRotate={() => rotateSelected(part.id)}
            onDelete={() => deleteSelected(part.id)}
          />
        ))}

        <div
          style={{
            position: 'absolute',
            right: 16,
            bottom: 14,
            maxWidth: 330,
            padding: 12,
            borderRadius: 14,
            background: 'rgba(255,255,255,0.92)',
            border: '1px solid #e2e8f0',
            color: '#334155',
            fontSize: 12,
            lineHeight: 1.5,
          }}
        >
          <b>Current demo:</b> D13/PB5 থেকে resistor হয়ে LED, তারপর GND. আপনার code pin 13 HIGH করলে LED জ্বলবে, LOW করলে নিভবে।
          <br />
          <b>Note:</b> Button এখন visual component. পরের ধাপে এটাকে CPU input pin-এর সাথে bind করবো।
        </div>

        {selectedPart && (
          <div
            style={{
              position: 'absolute',
              left: 16,
              bottom: 14,
              padding: '8px 11px',
              borderRadius: 999,
              background: '#ecfeff',
              border: '1px solid #67e8f9',
              color: '#155e75',
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            Selected: {selectedPart.type} · x:{Math.round(selectedPart.x)} y:{Math.round(selectedPart.y)} rot:{selectedPart.rotation}°
          </div>
        )}
      </div>
    </div>
  );
}
