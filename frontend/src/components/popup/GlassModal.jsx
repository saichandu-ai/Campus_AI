import { RotateCcw, X } from 'lucide-react';
import { usePopup } from '../../context/PopupContext';
import { UNIVERSE_LOCATIONS } from '../three/universeLocations';

export function GlassModal({
  title,
  subtitle,
  icon: Icon,
  maxWidth = 'max-w-lg',
  showWorkspaceSwitcher = true,
  children,
}) {
  const {
    activePopup,
    isClosing,
    closePopup,
    focusedLocation,
    focusLocation,
    returnToUniverse,
  } = usePopup();

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-opacity duration-170 ${
        isClosing ? 'opacity-0' : 'opacity-100'
      }`}
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        onClick={closePopup}
        className="fixed inset-0 bg-[#1F2A24]/25 backdrop-blur-xs"
      />

      {/* Spring-like Glass Panel */}
      <div
        className={`relative z-10 w-full ${maxWidth} overflow-hidden rounded-3xl border border-white/80 bg-[#FBF9F4]/92 shadow-2xl backdrop-blur-2xl transition-all duration-200 ease-out ${
          isClosing
            ? 'scale-95 opacity-0 translate-y-2'
            : 'scale-100 opacity-100 translate-y-0 animate-campus-enter'
        }`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#294635]/10 bg-white/60 px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            {Icon && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#294635]/10 text-[#294635]">
                <Icon className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-[#1F2A24]">{title}</h2>
              {subtitle && <p className="truncate text-xs text-[#5C6B61]">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {focusedLocation && (
              <button
                type="button"
                onClick={returnToUniverse}
                className="inline-flex items-center gap-1 rounded-xl border border-[#7966A9]/25 bg-[#E8E3F5]/75 px-2.5 py-1.5 text-[11px] font-semibold text-[#4A3B73] transition hover:bg-[#E8E3F5]"
              >
                <RotateCcw className="h-3 w-3" />
                Return to Universe
              </button>
            )}
            <button
              type="button"
              onClick={closePopup}
              className="rounded-xl p-1.5 text-[#5C6B61] transition hover:bg-[#EEE9DD] hover:text-[#1F2A24]"
              aria-label="Close popup"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-6">{children}</div>

        {/* Seamless Floating Workspace Switcher */}
        {showWorkspaceSwitcher && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#294635]/10 bg-white/55 px-5 py-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#547D5C]">
              Fly to Workspace
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {UNIVERSE_LOCATIONS.map((loc) => {
                const isCurrent =
                  focusedLocation?.id === loc.id ||
                  activePopup?.type === loc.popupType;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => focusLocation(loc)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      isCurrent
                        ? 'bg-[#294635] text-[#F7F5EF]'
                        : 'bg-[#EEE9DD]/75 text-[#4B5A51] hover:bg-[#EEE9DD] hover:text-[#294635]'
                    }`}
                  >
                    {loc.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
