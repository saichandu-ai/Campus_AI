import { Component, Suspense, lazy } from 'react';
import { Compass, RotateCcw } from 'lucide-react';
import { use3DCapability } from '../../hooks/use3DCapability';
import { usePopup } from '../../context/PopupContext';
import { UNIVERSE_LOCATIONS } from './universeLocations';

const UniverseCanvas = lazy(() => import('./UniverseCanvas'));

class UniverseErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

export function UniverseBackground() {
  const canRender3D = use3DCapability();
  const {
    hovered3D,
    setHovered3D,
    focusedLocation,
    focusLocation,
    returnToUniverse,
  } = usePopup();

  return (
    <>
      {canRender3D && (
        <div className="fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
          <UniverseErrorBoundary>
            <Suspense fallback={null}>
              <UniverseCanvas
                focusedLocation={focusedLocation}
                onHover={setHovered3D}
                onSelect={(loc) => focusLocation(loc)}
              />
            </Suspense>
          </UniverseErrorBoundary>
        </div>
      )}

      {/* Cursor Tooltip for Hovered 3D Location */}
      {canRender3D && hovered3D && !focusedLocation && (
        <div
          className="pointer-events-none fixed z-40 rounded-2xl border border-white/85 bg-white/88 px-3.5 py-2 shadow-xl backdrop-blur-xl transition-opacity duration-150"
          style={{
            left: Math.min(window.innerWidth - 220, hovered3D.x + 14),
            top: Math.max(12, hovered3D.y - 58),
          }}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#7966A9]">
            {hovered3D.category}
          </p>
          <p className="text-xs font-bold text-[#1F2A24]">{hovered3D.title}</p>
          <p className="text-[10px] text-[#5C6B61]">Click to fly here</p>
        </div>
      )}

      {/* Keyboard & Touch Accessible 3D Universe Explorer Dock */}
      <nav
        aria-label="3D Universe Locations"
        className="pointer-events-auto fixed bottom-3 sm:bottom-4 left-1/2 z-30 -translate-x-1/2 flex max-w-[calc(100vw-1rem)] sm:max-w-none overflow-x-auto items-center gap-1 sm:gap-1.5 rounded-full border border-white/85 bg-white/78 px-2 sm:px-2.5 py-1.5 shadow-lg backdrop-blur-xl"
      >
        <span className="hidden sm:inline-flex items-center gap-1 px-2 text-[10px] font-bold uppercase tracking-wider text-[#547D5C]">
          <Compass className="h-3.5 w-3.5" />
          3D Universe
        </span>
        {UNIVERSE_LOCATIONS.map((loc) => {
          const isActive = focusedLocation?.id === loc.id;
          return (
            <button
              key={loc.id}
              type="button"
              onClick={() => (isActive ? returnToUniverse() : focusLocation(loc))}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                isActive
                  ? 'bg-[#294635] text-[#F7F5EF] shadow-xs'
                  : 'text-[#4B5A51] hover:bg-[#EEE9DD]/85 hover:text-[#294635]'
              }`}
            >
              {loc.title}
            </button>
          );
        })}
        {focusedLocation && (
          <button
            type="button"
            onClick={returnToUniverse}
            className="ml-1 inline-flex items-center gap-1 rounded-full bg-[#7966A9] px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-[#675596]"
          >
            <RotateCcw className="h-3 w-3" />
            Return
          </button>
        )}
      </nav>
    </>
  );
}
