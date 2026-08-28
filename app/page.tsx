'use client';

import { useState, useRef, useEffect } from 'react';
import ArduinoBoard from '@/components/ArduinoBoard';
import Breadboard from '@/components/Breadboard';
import DraggableComponent from '@/components/DraggableComponent';
import LED from '@/components/LED';
import Editor from '@monaco-editor/react';
import { CPU, avrInstruction } from 'avr8js';

const FLASH_SIZE = 0x8000;

const DEFAULT_CODE = `#include <avr/io.h>
#include <util/delay.h>

int main(void) {
  DDRB |= (1 << PB5);
  while (1) {
    PORTB ^= (1 << PB5);
    _delay_ms(500);
  }
}
`;

function parseIntelHex(hexText: string): Uint8Array {
  const lines = hexText.split('\n').filter((l) => l.trim().startsWith(':'));
  const bytes: number[] = [];

  for (const line of lines) {
    const clean = line.trim().slice(1);
    const byteCount = parseInt(clean.substring(0, 2), 16);
    const recordType = parseInt(clean.substring(6, 8), 16);

    if (recordType === 0) {
      const dataStart = 8;
      for (let i = 0; i < byteCount; i++) {
        const byteHex = clean.substring(dataStart + i * 2, dataStart + i * 2 + 2);
        bytes.push(parseInt(byteHex, 16));
      }
    }
  }

  return new Uint8Array(bytes);
}

export default function Home() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [ledOn, setLedOn] = useState(false);
  const [currentHole, setCurrentHole] = useState<{ cathode: string; anode: string }>({ cathode: 'a10', anode: 'a11' });
  const [previewHole, setPreviewHole] = useState<{ cathodeHole: string; anodeHole: string } | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [status, setStatus] = useState<'idle' | 'compiling' | 'running' | 'error'>('idle');
  const runningRef = useRef(false);

  // Zoom & Pan Canvas Transform State
  const [transform, setTransform] = useState<{ scale: number; x: number; y: number }>({
    scale: 0.85,
    x: 0,
    y: 0,
  });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ clientX: number; clientY: number; startX: number; startY: number }>({
    clientX: 0,
    clientY: 0,
    startX: 0,
    startY: 0,
  });

  const canvasContainerRef = useRef<HTMLDivElement>(null);

  // Smooth Zoom-at-Mouse-Pointer Handler
  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    e.preventDefault();
    if (!canvasContainerRef.current) return;

    const rect = canvasContainerRef.current.getBoundingClientRect();
    // Mouse coordinates relative to viewport
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Zoom step
    const ZOOM_SPEED = 0.0015;
    const delta = -e.deltaY * ZOOM_SPEED;
    const newScale = Math.min(Math.max(0.3, transform.scale * (1 + delta)), 3.5);

    // Zoom toward the exact mouse pointer position
    const ratio = newScale / transform.scale;
    const newX = mouseX - (mouseX - transform.x) * ratio;
    const newY = mouseY - (mouseY - transform.y) * ratio;

    setTransform({
      scale: newScale,
      x: newX,
      y: newY,
    });
  }

  // Pan Canvas with Right Mouse Button or Middle Click or Alt+Drag
  function handleCanvasMouseDown(e: React.MouseEvent<HTMLDivElement>) {
    // Middle click (button 1), Right click (button 2), or Left click directly on background (not components)
    if (e.button === 1 || e.button === 2 || (e.button === 0 && e.target === canvasContainerRef.current)) {
      e.preventDefault();
      setIsPanning(true);
      panStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        startX: transform.x,
        startY: transform.y,
      };
    }
  }

  useEffect(() => {
    if (!isPanning) return;

    function handleMouseMove(e: MouseEvent) {
      const dx = e.clientX - panStartRef.current.clientX;
      const dy = e.clientY - panStartRef.current.clientY;
      setTransform((prev) => ({
        ...prev,
        x: panStartRef.current.startX + dx,
        y: panStartRef.current.startY + dy,
      }));
    }

    function handleMouseUp() {
      setIsPanning(false);
    }

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isPanning]);

  function resetZoom() {
    setTransform({ scale: 0.85, x: 0, y: 0 });
  }

  async function handleRun() {
    setStatus('compiling');
    setLog([]);
    runningRef.current = false;

    try {
      const response = await fetch('http://localhost:5000/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });

      const result = await response.json();

      if (!result.success) {
        setStatus('error');
        setLog([`কম্পাইল এরর: ${result.error}`]);
        return;
      }

      setStatus('running');
      runSimulation(result.hex);
    } catch (err) {
      setStatus('error');
      setLog([`সার্ভার এরর: ${err}`]);
    }
  }

  function runSimulation(hexText: string) {
    const data = parseIntelHex(hexText);
    const progMem = new Uint16Array(FLASH_SIZE / 2);
    for (let i = 0; i < data.length; i += 2) {
      progMem[i / 2] = data[i] | ((data[i + 1] || 0) << 8);
    }

    const cpu = new CPU(progMem);
    let lastPortB = 0;
    runningRef.current = true;

    function loop() {
      if (!runningRef.current) return;

      for (let i = 0; i < 500000; i++) {
        avrInstruction(cpu);
        cpu.tick();
      }

      const portB = cpu.data[0x25];
      const pin5 = (portB >> 5) & 1;

      if (portB !== lastPortB) {
        setLedOn(pin5 === 1);
        setLog((prev) => [...prev.slice(-9), `PORTB changed: PB5 = ${pin5}`]);
        lastPortB = portB;
      }

      requestAnimationFrame(loop);
    }

    loop();
  }

  return (
    <main style={{ display: 'flex', height: '100vh', fontFamily: 'monospace', overflow: 'hidden' }}>
      {/* বাম পাশে কোড এডিটর */}
      <div style={{ width: '45%', display: 'flex', flexDirection: 'column', borderRight: '1px solid #334155' }}>
        <div style={{ padding: '10px 16px', background: '#18181b', display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            onClick={handleRun}
            disabled={status === 'compiling'}
            style={{
              padding: '8px 22px',
              background: status === 'compiling' ? '#52525b' : '#059669',
              color: 'white',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
            }}
          >
            {status === 'compiling' ? 'কম্পাইল হচ্ছে...' : '▶ Run Code'}
          </button>
          <span style={{ fontSize: 13, color: '#a1a1aa' }}>
            Status: <b style={{ color: status === 'running' ? '#34d399' : status === 'error' ? '#f87171' : '#e4e4e7' }}>{status.toUpperCase()}</b>
          </span>
        </div>
        <Editor
          height="100%"
          defaultLanguage="c"
          theme="vs-dark"
          value={code}
          onChange={(val) => setCode(val || '')}
        />
      </div>

      {/* ডান পাশে ইন্টারেক্টিভ জুম ও প্যান সিমুলেশন ক্যানভাস */}
      <div
        ref={canvasContainerRef}
        onWheel={handleWheel}
        onMouseDown={handleCanvasMouseDown}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          width: '55%',
          height: '100%',
          position: 'relative',
          background: '#121316',
          overflow: 'hidden',
          cursor: isPanning ? 'grabbing' : 'default',
          userSelect: 'none',
        }}
      >
        {/* জুম কন্ট্রোল ও স্ট্যাটাস ভাসমান টুলবার */}
        <div
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            zIndex: 100,
            background: 'rgba(24, 24, 27, 0.88)',
            backdropFilter: 'blur(8px)',
            border: '1px solid #27272a',
            padding: '6px 12px',
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            color: '#e4e4e7',
            fontSize: 12,
            boxShadow: '0 8px 16px rgba(0,0,0,0.4)',
          }}
        >
          <span>Zoom: <b>{Math.round(transform.scale * 100)}%</b></span>
          <button
            onClick={() => setTransform((prev) => ({ ...prev, scale: Math.min(3.5, prev.scale + 0.15) }))}
            style={{ padding: '3px 8px', background: '#27272a', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}
          >
            +
          </button>
          <button
            onClick={() => setTransform((prev) => ({ ...prev, scale: Math.max(0.3, prev.scale - 0.15) }))}
            style={{ padding: '3px 8px', background: '#27272a', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}
          >
            -
          </button>
          <button
            onClick={resetZoom}
            style={{ padding: '3px 8px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600 }}
          >
            Reset
          </button>
        </div>

        {/* নির্দেশিকা টুলটিপ */}
        <div
          style={{
            position: 'absolute',
            bottom: 16,
            left: 16,
            zIndex: 100,
            background: 'rgba(24, 24, 27, 0.75)',
            backdropFilter: 'blur(6px)',
            border: '1px solid #27272a',
            padding: '6px 12px',
            borderRadius: 6,
            color: '#94a3b8',
            fontSize: 11,
          }}
        >
          💡 <b>Mouse Scroll:</b> Zoom in/out at pointer | <b>Right-click / Drag:</b> Pan canvas
        </div>

        {/* ট্রান্সফর্ম কনটেইনার (যেখানে আর্দুইনো এবং ব্রেডবোর্ড রয়েছে) */}
        <div
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
            transformOrigin: '0 0',
            width: '960px',
            margin: '40px auto 0 auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 28,
            transition: isPanning ? 'none' : 'transform 0.05s ease-out',
            pointerEvents: 'auto',
          }}
        >
          {/* 1. Arduino Uno Board */}
          <div style={{ width: '100%', maxWidth: 540, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <ArduinoBoard pin13On={ledOn} />
          </div>

          {/* 2. Interactive Breadboard with Wokwi LED */}
          <div style={{ width: '100%', maxWidth: 950 }}>
            <Breadboard
              cathodeHole={previewHole?.cathodeHole || currentHole.cathode}
              anodeHole={previewHole?.anodeHole || currentHole.anode}
            >
              <DraggableComponent
                componentId="led1"
                initialHoleId="a10"
                onPositionChange={(placement) => {
                  if (placement) {
                    setCurrentHole({ cathode: placement.cathodeHole, anode: placement.anodeHole });
                    console.log('LED moved to:', placement);
                  }
                }}
                onPreviewChange={(preview) => {
                  setPreviewHole(preview);
                }}
              >
                <LED on={ledOn} color="red" />
              </DraggableComponent>
            </Breadboard>
          </div>
        </div>
      </div>
    </main>
  );
}
