import { Component, Suspense, lazy, useState } from 'react';
import { RotateCcw, Users } from 'lucide-react';
import { use3DCapability } from '../../hooks/use3DCapability';

const Collab3DCanvas = lazy(() => import('./Collab3DCanvas'));

class Collab3DErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

export function Collab3DSpace({
  rooms,
  onlineUserIds,
  selectedRoomId,
  onSelectRoom,
}) {
  const canRender3D = use3DCapability();
  const [focusPos, setFocusPos] = useState(null);

  if (rooms.length === 0) {
    return null;
  }

  return (
    <div className="campus-card relative overflow-hidden rounded-3xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-[#547D5C]" />
          <span className="text-xs font-bold text-[#294635]">
            3D Collaborative Study Portals ({onlineUserIds.length} online)
          </span>
        </div>
        {focusPos && (
          <button
            type="button"
            onClick={() => setFocusPos(null)}
            className="inline-flex items-center gap-1 rounded-full bg-[#E8E3F5] px-3 py-1 text-[11px] font-semibold text-[#4A3B73]"
          >
            <RotateCcw className="h-3 w-3" /> Reset Camera
          </button>
        )}
      </div>

      {canRender3D ? (
        <div className="h-56 w-full rounded-2xl bg-gradient-to-br from-[#FBF9F4] via-[#EEE9DD]/45 to-[#E8E3F5]/45">
          <Collab3DErrorBoundary>
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center text-xs text-[#66756B]">
                  Loading 3D Study Portals...
                </div>
              }
            >
              <Collab3DCanvas
                rooms={rooms}
                onlineUserIds={onlineUserIds}
                selectedRoomId={selectedRoomId}
                focusPos={focusPos}
                onSelectRoom={(room, pos) => {
                  setFocusPos(pos);
                  onSelectRoom?.(room);
                }}
              />
            </Suspense>
          </Collab3DErrorBoundary>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 py-2">
          {rooms.slice(0, 5).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => onSelectRoom?.(r)}
              className={`rounded-2xl border px-3.5 py-2 text-left text-xs transition ${
                selectedRoomId === r.id
                  ? 'border-[#294635] bg-[#294635] text-white'
                  : 'border-[#294635]/15 bg-[#F7F5EF] text-[#1F2A24]'
              }`}
            >
              <p className="font-bold">{r.name}</p>
              <p className="text-[10px] opacity-80">{r.subject}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
