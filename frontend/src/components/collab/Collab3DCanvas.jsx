import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Html, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function PortalNode({ room, position, isSelected, onlineCount, onSelect }) {
  const ref = useRef(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * (hovered ? 0.9 : 0.28);
    const targetScale = hovered || isSelected ? 1.18 : 1;
    ref.current.scale.setScalar(THREE.MathUtils.lerp(ref.current.scale.x, targetScale, 0.1));
    ref.current.position.y =
      position[1] + Math.sin(state.clock.elapsedTime * 1.4 + position[0]) * 0.18;
  });

  const portalColor = room.is_private ? '#7966A9' : '#547D5C';

  return (
    <group
      ref={ref}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(room, position);
      }}
    >
      {/* Portal Torus */}
      <mesh>
        <torusGeometry args={[0.72, 0.08, 16, 48]} />
        <meshStandardMaterial
          color={portalColor}
          roughness={0.3}
          metalness={0.2}
          emissive={portalColor}
          emissiveIntensity={hovered || isSelected ? 0.65 : 0.15}
        />
      </mesh>
      {/* Glowing Core */}
      <mesh>
        <circleGeometry args={[0.64, 32]} />
        <meshPhysicalMaterial
          color={room.is_private ? '#E8E3F5' : '#DCE9DC'}
          roughness={0.12}
          transmission={0.65}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* Floating Glass Label */}
      <Html position={[0, -1.05, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded-2xl border border-white/90 bg-white/90 px-3 py-1.5 text-center shadow-md backdrop-blur-md">
          <p className="text-[11px] font-bold text-[#294635]">{room.name}</p>
          <p className="text-[9px] font-medium text-[#5C6B61]">
            {room.subject} • {onlineCount} online
          </p>
        </div>
      </Html>
    </group>
  );
}

function AvatarOrb({ index, total }) {
  const angle = (index / Math.max(1, total)) * Math.PI * 2;
  const x = Math.cos(angle) * 3.1;
  const z = Math.sin(angle) * 1.4 - 0.8;
  return (
    <Float speed={2.2} floatIntensity={0.35}>
      <mesh position={[x, 1.35 + (index % 2) * 0.4, z]}>
        <sphereGeometry args={[0.16, 20, 20]} />
        <meshStandardMaterial
          color="#5EEAD4"
          emissive="#2DD4BF"
          emissiveIntensity={0.75}
          roughness={0.25}
        />
      </mesh>
    </Float>
  );
}

function CollabScene({ rooms, onlineUserIds, selectedRoomId, focusPos, onSelectRoom }) {
  const { camera } = useThree();
  const desiredCam = useMemo(() => new THREE.Vector3(0, 0.3, 6.8), []);
  const lookTarget = useMemo(() => new THREE.Vector3(0, 0, 0), []);

  useFrame((state, delta) => {
    const smooth = 1 - Math.exp(-3.5 * delta);
    if (focusPos) {
      desiredCam.set(focusPos[0] * 0.65, focusPos[1] + 0.3, 4.4);
      lookTarget.lerp(new THREE.Vector3(...focusPos), smooth);
    } else {
      desiredCam.set(state.pointer.x * 0.7, 0.3 + state.pointer.y * 0.4, 6.8);
      lookTarget.lerp(new THREE.Vector3(0, 0, 0), smooth);
    }
    camera.position.lerp(desiredCam, smooth);
    camera.lookAt(lookTarget);
  });

  const displayedRooms = rooms.slice(0, 5);
  const positions = displayedRooms.map((_, idx) => {
    const spread = displayedRooms.length <= 1 ? 0 : (idx - (displayedRooms.length - 1) / 2) * 2.35;
    return [spread, idx % 2 === 0 ? 0.15 : -0.25, idx % 2 === 0 ? 0 : -0.7];
  });

  return (
    <>
      <hemisphereLight args={['#FFFDF7', '#D6DDD2', 0.95]} />
      <directionalLight position={[5, 6, 4]} intensity={1.15} color="#FFE9C7" />
      <directionalLight position={[-5, 2, 3]} intensity={0.65} color="#C8BFE7" />
      <Sparkles count={28} scale={[11, 5, 5]} size={2} speed={0.25} opacity={0.45} color="#F3D59B" />

      {displayedRooms.map((room, idx) => {
        const onlineInRoom = (room.members || []).filter((m) =>
          onlineUserIds.includes(m.id)
        ).length;
        return (
          <PortalNode
            key={room.id}
            room={room}
            position={positions[idx]}
            isSelected={selectedRoomId === room.id}
            onlineCount={onlineInRoom}
            onSelect={onSelectRoom}
          />
        );
      })}

      {onlineUserIds.slice(0, 8).map((uid, idx) => (
        <AvatarOrb key={uid} index={idx} total={Math.min(8, onlineUserIds.length)} />
      ))}
    </>
  );
}

export default function Collab3DCanvas(props) {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  return (
    <Canvas
      dpr={isMobile ? [1, 1.25] : [1, 1.5]}
      camera={{ position: [0, 0.3, isMobile ? 7.8 : 6.8], fov: 44 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: isMobile ? 'default' : 'high-performance',
      }}
      style={{ background: 'transparent' }}
    >
      <CollabScene {...props} />
    </Canvas>
  );
}
