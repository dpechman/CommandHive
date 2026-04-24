import { useRef } from 'react';
import { usePixiCanvas } from '../../hooks/usePixiCanvas';

export function PixiCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  usePixiCanvas(containerRef);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
    />
  );
}
