import { useState } from 'react';

/**
 * Lightweight mouse-responsive wrapper for optimized transparent WebP 3D assets.
 */
export function FloatingAsset({
  src,
  alt,
  className = '',
  floatSlow = false,
  parallaxStrength = 10,
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setOffset({
      x: Math.round(nx * parallaxStrength),
      y: Math.round(ny * parallaxStrength),
    });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      className={`inline-flex items-center justify-center transition-transform duration-300 ease-out ${className}`}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
      }}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={`h-full w-full object-contain select-none drop-shadow-sm ${
          floatSlow ? 'animate-campus-float-slow' : 'animate-campus-float'
        }`}
      />
    </div>
  );
}
