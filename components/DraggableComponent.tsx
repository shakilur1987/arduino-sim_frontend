'use client';

import { useState, useRef, useEffect } from 'react';
import { HOLE_POSITIONS } from './holePositions';

interface DraggableComponentProps {
  componentId: string;
  initialHoleId?: string; // Main / primary pin hole id (e.g. 'a10')
  children: React.ReactNode;
  widthPercent?: number; // Optional component width in percentage of board width (defaults to 6.3%)
  style?: React.CSSProperties;
  onPositionChange?: (placement: { cathodeHole: string; anodeHole: string; primaryHole: string } | null) => void;
  onPreviewChange?: (preview: { cathodeHole: string; anodeHole: string; primaryHole: string } | null) => void;
}

interface Position {
  x: number;
  y: number;
}

// 1 Breadboard column pitch in percentage of total 952px width
const COLUMN_PITCH_PCT = (14 / 952) * 100; // ~1.470588%
const DEFAULT_COMPONENT_WIDTH_PCT = (60 / 952) * 100; // ~6.30252%

export function getSecondaryHoleId(primaryHoleId: string): string | null {
  const match = primaryHoleId.match(/^([a-j])(\d+)$/);
  if (match) {
    const row = match[1];
    const col = parseInt(match[2], 10);
    if (col < 63) {
      const nextHole = `${row}${col + 1}`;
      if (HOLE_POSITIONS[nextHole]) {
        return nextHole;
      }
    }
  }

  const railMatch = primaryHoleId.match(/^(rail-[a-z]+-[a-z]+-)(\d+)$/);
  if (railMatch) {
    const prefix = railMatch[1];
    const col = parseInt(railMatch[2], 10);
    const nextHole = `${prefix}${col + 1}`;
    if (HOLE_POSITIONS[nextHole]) {
      return nextHole;
    }
  }

  return null;
}

export default function DraggableComponent({
  componentId,
  initialHoleId = 'a10',
  children,
  widthPercent = DEFAULT_COMPONENT_WIDTH_PCT,
  style,
  onPositionChange,
  onPreviewChange,
}: DraggableComponentProps) {
  // Pin placement anchor: center between pins for 2-pin parts
  const [position, setPosition] = useState<Position>(() => {
    if (initialHoleId && HOLE_POSITIONS[initialHoleId]) {
      const hole = HOLE_POSITIONS[initialHoleId];
      return {
        x: hole.leftPct + COLUMN_PITCH_PCT / 2,
        y: hole.topPct,
      };
    }
    return { x: 50, y: 50 };
  });

  const [isDragging, setIsDragging] = useState(false);
  const [currentHoleId, setCurrentHoleId] = useState<string | null>(initialHoleId || 'a10');
  const [previewHoleId, setPreviewHoleId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  
  // Track mouse grab offset relative to component anchor so it never jumps!
  const grabOffsetPctRef = useRef<Position>({ x: 0, y: 0 });

  useEffect(() => {
    if (initialHoleId && HOLE_POSITIONS[initialHoleId]) {
      const hole = HOLE_POSITIONS[initialHoleId];
      setPosition({ x: hole.leftPct + COLUMN_PITCH_PCT / 2, y: hole.topPct });
      setCurrentHoleId(initialHoleId);
    }
  }, [initialHoleId]);

  function findNearestHole(
    percentX: number,
    percentY: number
  ): { holeId: string; distance: number } | null {
    const primaryPinX = percentX - COLUMN_PITCH_PCT / 2;
    let nearest: { holeId: string; distance: number } | null = null;
    const SNAP_DISTANCE = 8; // Snap threshold percentage

    for (const [holeId, hole] of Object.entries(HOLE_POSITIONS)) {
      const dx = hole.leftPct - primaryPinX;
      const dy = hole.topPct - percentY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < SNAP_DISTANCE) {
        if (!nearest || distance < nearest.distance) {
          nearest = { holeId, distance };
        }
      }
    }

    return nearest;
  }

  // Convert mouse screen coordinates into percentage inside breadboard container
  function getBoardPercentage(clientX: number, clientY: number): Position | null {
    const parent = containerRef.current?.parentElement;
    if (!parent) return null;

    const parentRect = parent.getBoundingClientRect();
    if (parentRect.width === 0 || parentRect.height === 0) return null;

    const pctX = ((clientX - parentRect.left) / parentRect.width) * 100;
    const pctY = ((clientY - parentRect.top) / parentRect.height) * 100;

    return {
      x: pctX,
      y: pctY,
    };
  }

  function handleMouseDown(e: React.MouseEvent) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    // Calculate exact grab point offset so clicking anywhere on the component doesn't jump!
    const mousePct = getBoardPercentage(e.clientX, e.clientY);
    if (mousePct) {
      grabOffsetPctRef.current = {
        x: mousePct.x - position.x,
        y: mousePct.y - position.y,
      };
    } else {
      grabOffsetPctRef.current = { x: 0, y: 0 };
    }

    setIsDragging(true);
  }

  useEffect(() => {
    if (!isDragging) return;

    function handleMouseMove(e: MouseEvent) {
      const mouseCoords = getBoardPercentage(e.clientX, e.clientY);
      if (!mouseCoords) return;

      // Compensate for initial grab offset
      const newX = Math.max(0, Math.min(100, mouseCoords.x - grabOffsetPctRef.current.x));
      const newY = Math.max(0, Math.min(100, mouseCoords.y - grabOffsetPctRef.current.y));

      setPosition({ x: newX, y: newY });

      const nearest = findNearestHole(newX, newY);
      const priHole = nearest ? nearest.holeId : null;
      setPreviewHoleId(priHole);

      if (priHole) {
        const secHole = getSecondaryHoleId(priHole) || priHole;
        onPreviewChange?.({ cathodeHole: priHole, anodeHole: secHole, primaryHole: priHole });
      } else {
        onPreviewChange?.(null);
      }
    }

    function handleMouseUp(e: MouseEvent) {
      setIsDragging(false);

      const mouseCoords = getBoardPercentage(e.clientX, e.clientY);
      if (mouseCoords) {
        const finalX = Math.max(0, Math.min(100, mouseCoords.x - grabOffsetPctRef.current.x));
        const finalY = Math.max(0, Math.min(100, mouseCoords.y - grabOffsetPctRef.current.y));

        const nearest = findNearestHole(finalX, finalY);

        if (nearest && HOLE_POSITIONS[nearest.holeId]) {
          const primaryHole = nearest.holeId;
          const secondaryHole = getSecondaryHoleId(primaryHole) || primaryHole;
          const hole = HOLE_POSITIONS[primaryHole];

          setPosition({ x: hole.leftPct + COLUMN_PITCH_PCT / 2, y: hole.topPct });
          setCurrentHoleId(primaryHole);
          onPositionChange?.({ cathodeHole: primaryHole, anodeHole: secondaryHole, primaryHole });
        } else {
          if (currentHoleId && HOLE_POSITIONS[currentHoleId]) {
            const hole = HOLE_POSITIONS[currentHoleId];
            setPosition({ x: hole.leftPct + COLUMN_PITCH_PCT / 2, y: hole.topPct });
            const secondaryHole = getSecondaryHoleId(currentHoleId) || currentHoleId;
            onPositionChange?.({ cathodeHole: currentHoleId, anodeHole: secondaryHole, primaryHole: currentHoleId });
          }
        }
      }
      setPreviewHoleId(null);
      onPreviewChange?.(null);
    }

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, currentHoleId, onPositionChange, onPreviewChange]);

  const activePrimary = previewHoleId || currentHoleId;
  const activeSecondary = activePrimary ? getSecondaryHoleId(activePrimary) : null;
  const badgeLabel = activePrimary ? (activeSecondary ? `(-) ${activePrimary}   |   (+) ${activeSecondary}` : activePrimary) : '';

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      style={{
        position: 'absolute',
        left: `${position.x}%`,
        top: `${position.y}%`,
        width: `${widthPercent}%`,
        /* Pin tips end at the bottom center of the container (y=100%) exactly on the hole */
        transform: 'translate(-50%, -100%)',
        cursor: isDragging ? 'grabbing' : 'grab',
        userSelect: 'none',
        zIndex: isDragging ? 999 : (style?.zIndex || 10),
        touchAction: 'none',
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-end',
        filter: isDragging
          ? 'drop-shadow(0 12px 20px rgba(0,0,0,0.5)) drop-shadow(0 0 10px rgba(59,130,246,0.6))'
          : 'drop-shadow(0 3px 6px rgba(0,0,0,0.3))',
        transition: isDragging ? 'none' : 'left 0.08s ease-out, top 0.08s ease-out',
        ...style,
      }}
    >
      {/* Active Pin Holes Indicator Badge (Shows only while dragging or hovering) */}
      {isDragging && badgeLabel && (
        <div
          style={{
            position: 'absolute',
            top: '-32px',
            fontSize: '11px',
            fontFamily: 'monospace',
            fontWeight: 700,
            background: '#1e293b',
            color: '#fff',
            padding: '3px 10px',
            borderRadius: '6px',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
            border: '1px solid #3b82f6',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#93c5fd' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#3b82f6' }} />
            (-) {activePrimary}
          </span>
          <span style={{ color: '#64748b' }}>•</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#fca5a5' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#ef4444' }} />
            (+) {activeSecondary}
          </span>
        </div>
      )}

      {/* Universal Component Graphics Container */}
      <div
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        {children}
      </div>
    </div>
  );
}
