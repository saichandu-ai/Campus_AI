import { cloneElement, isValidElement, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Html, RoundedBox, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { UNIVERSE_LOCATIONS } from './universeLocations';

function useGlobalPointer() {
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const updateFromCoords = (clientX, clientY) => {
      pointer.current.x = (clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -(clientY / window.innerHeight) * 2 + 1;
    };
    const onMove = (e) => updateFromCoords(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      const touch = e.touches?.[0];
      if (touch) updateFromCoords(touch.clientX, touch.clientY);
    };
    const onLeave = () => {
      pointer.current.x = 0;
      pointer.current.y = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);
    window.addEventListener('touchstart', onTouchMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onLeave, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('touchstart', onTouchMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onLeave);
    };
  }, []);

  return pointer;
}

function InteractiveLocation({
  location,
  posOverride = null,
  baseScale = 1,
  speedFactor = 1,
  rotSpeed = [0.08, 0.16, 0.04],
  floatSpeed = 1.5,
  floatAmp = 0.24,
  phase = 0,
  pointerRef,
  isFocused,
  onHover,
  onSelect,
  children,
}) {
  const groupRef = useRef(null);
  const [hovered, setHovered] = useState(false);
  const { camera } = useThree();
  const projVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;

    const t = state.clock.elapsedTime + phase;
    const px = pointerRef.current.x;
    const py = pointerRef.current.y;
    const [bx, by, bz] = posOverride || location.basePos;

    const targetX = bx + px * location.depthSpeed;
    const targetY = by + py * (location.depthSpeed * 0.72) + Math.sin(t * floatSpeed * speedFactor) * floatAmp;
    const targetZ = bz;

    projVec.set(targetX, targetY, targetZ).project(camera);
    const dx = projVec.x - px;
    const dy = projVec.y - py;
    const dist = Math.hypot(dx, dy);
    const proximity = Math.max(0, 1 - dist / 0.72);

    const pushX = targetX + (dist > 0.001 ? (dx / dist) * proximity * 0.24 : 0);
    const pushY = targetY + (dist > 0.001 ? (dy / dist) * proximity * 0.2 : 0);

    grp.position.x = THREE.MathUtils.lerp(grp.position.x, pushX, 0.06);
    grp.position.y = THREE.MathUtils.lerp(grp.position.y, pushY, 0.06);
    grp.position.z = THREE.MathUtils.lerp(
      grp.position.z,
      targetZ + proximity * 0.4 + (hovered || isFocused ? 0.35 : 0),
      0.08
    );

    const targetScale = baseScale * (1 + proximity * 0.14 + (hovered ? 0.16 : 0) + (isFocused ? 0.12 : 0));
    grp.scale.setScalar(THREE.MathUtils.lerp(grp.scale.x, targetScale, 0.1));

    const spinBoost = (1 + proximity * 1.8 + (hovered ? 1.5 : 0)) * speedFactor;
    grp.rotation.x += delta * rotSpeed[0] * spinBoost;
    grp.rotation.y += delta * rotSpeed[1] * spinBoost;
    grp.rotation.z += delta * rotSpeed[2] * spinBoost;
  });

  const enhancedChild = isValidElement(children)
    ? cloneElement(children, { hovered: hovered || isFocused })
    : children;

  return (
    <group
      ref={groupRef}
      position={location.basePos}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
        onHover?.({ ...location, x: e.clientX, y: e.clientY });
      }}
      onPointerMove={(e) => {
        if (hovered) {
          onHover?.({ ...location, x: e.clientX, y: e.clientY });
        }
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
        document.body.style.cursor = 'auto';
        onHover?.(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(location);
      }}
    >
      {enhancedChild}

      {/* Floating 3D Label visible on hover */}
      {hovered && (
        <Html position={[0, 1.15, 0]} center distanceFactor={9} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-2xl border border-white/90 bg-white/90 px-3 py-1.5 text-center shadow-lg backdrop-blur-md">
            <p className="text-[9px] font-bold uppercase tracking-wider text-[#7966A9]">
              {location.category}
            </p>
            <p className="text-xs font-bold text-[#294635]">{location.title}</p>
          </div>
        </Html>
      )}
    </group>
  );
}

/* 1. AI Assistant Location: Glowing Lavender/Mint Core + Dual Orbital Rings */
function AIAssistantLocation({ hovered = false }) {
  return (
    <group>
      <mesh>
        <sphereGeometry args={[0.42, 32, 32]} />
        <meshStandardMaterial
          color="#C8BFE7"
          roughness={0.28}
          metalness={0.18}
          emissive="#7966A9"
          emissiveIntensity={hovered ? 0.55 : 0.18}
        />
      </mesh>
      <mesh rotation={[0.4, 0.2, 0]}>
        <torusGeometry args={[0.68, 0.045, 16, 48]} />
        <meshStandardMaterial
          color="#5EEAD4"
          roughness={0.25}
          emissive="#2DD4BF"
          emissiveIntensity={hovered ? 0.8 : 0.25}
        />
      </mesh>
      <mesh rotation={[-0.5, 0.6, 0.2]}>
        <torusGeometry args={[0.85, 0.03, 14, 48]} />
        <meshStandardMaterial
          color="#F3D59B"
          roughness={0.35}
          emissive="#F3D59B"
          emissiveIntensity={hovered ? 0.45 : 0.1}
        />
      </mesh>
    </group>
  );
}

/* 2. Study Planner Location: Floating Study Books + Orbital Planet */
function StudyPlannerLocation({ hovered = false }) {
  return (
    <group>
      <group rotation={[0.3, -0.35, 0.15]}>
        <RoundedBox args={[0.7, 0.9, 0.15]} radius={0.03} smoothness={3}>
          <meshStandardMaterial
            color="#7966A9"
            roughness={0.42}
            emissive="#7966A9"
            emissiveIntensity={hovered ? 0.42 : 0.06}
          />
        </RoundedBox>
        <RoundedBox args={[0.64, 0.84, 0.11]} radius={0.015} smoothness={2} position={[0.04, 0, 0]}>
          <meshStandardMaterial color="#F7F5EF" roughness={0.75} />
        </RoundedBox>
      </group>
      <mesh position={[0.68, 0.42, 0.18]}>
        <sphereGeometry args={[0.24, 24, 24]} />
        <meshStandardMaterial
          color="#F3D59B"
          roughness={0.35}
          emissive="#F3D59B"
          emissiveIntensity={hovered ? 0.45 : 0.1}
        />
      </mesh>
      <mesh position={[0.68, 0.42, 0.18]} rotation={[Math.PI / 2.3, 0.2, 0]}>
        <torusGeometry args={[0.4, 0.025, 12, 36]} />
        <meshStandardMaterial color="#547D5C" roughness={0.4} />
      </mesh>
    </group>
  );
}

/* 3. Task Manager Location: Stacked Milestone Blocks + Sage Book */
function TaskManagerLocation({ hovered = false }) {
  return (
    <group>
      <RoundedBox args={[0.56, 0.56, 0.56]} radius={0.09} smoothness={3} position={[0, 0.12, 0]}>
        <meshStandardMaterial
          color="#547D5C"
          roughness={0.4}
          emissive="#547D5C"
          emissiveIntensity={hovered ? 0.4 : 0.06}
        />
      </RoundedBox>
      <RoundedBox args={[0.36, 0.36, 0.36]} radius={0.07} smoothness={3} position={[0.52, -0.25, 0.22]}>
        <meshStandardMaterial
          color="#F3D59B"
          roughness={0.36}
          emissive="#F3D59B"
          emissiveIntensity={hovered ? 0.45 : 0.08}
        />
      </RoundedBox>
      <RoundedBox args={[0.3, 0.3, 0.3]} radius={0.06} smoothness={3} position={[-0.45, -0.3, 0.18]}>
        <meshStandardMaterial
          color="#294635"
          roughness={0.42}
          emissive="#547D5C"
          emissiveIntensity={hovered ? 0.35 : 0.05}
        />
      </RoundedBox>
    </group>
  );
}

/* 4. Focus Workspace Location: Translucent Glass Sphere + Pomodoro Halo Ring */
function FocusWorkspaceLocation({ hovered = false }) {
  return (
    <group>
      <mesh>
        <sphereGeometry args={[0.46, 32, 32]} />
        <meshPhysicalMaterial
          color="#D9F9F0"
          roughness={0.08}
          metalness={0.05}
          transmission={0.72}
          thickness={0.65}
          ior={1.38}
          clearcoat={1}
          emissive="#5EEAD4"
          emissiveIntensity={hovered ? 0.38 : 0.06}
          transparent
          opacity={0.9}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2.4, 0.25, 0]}>
        <torusGeometry args={[0.74, 0.048, 16, 48]} />
        <meshStandardMaterial
          color="#547D5C"
          roughness={0.35}
          emissive="#547D5C"
          emissiveIntensity={hovered ? 0.45 : 0.08}
        />
      </mesh>
    </group>
  );
}

/* 5. Productivity Analytics Location: Ascending 3D Prisms + Aqua Octahedron */
function AnalyticsLocation({ hovered = false }) {
  return (
    <group>
      <RoundedBox args={[0.2, 0.44, 0.2]} radius={0.04} smoothness={2} position={[-0.28, -0.18, 0]}>
        <meshStandardMaterial color="#A3B18A" roughness={0.4} />
      </RoundedBox>
      <RoundedBox args={[0.2, 0.72, 0.2]} radius={0.04} smoothness={2} position={[0, -0.04, 0]}>
        <meshStandardMaterial
          color="#547D5C"
          roughness={0.38}
          emissive="#547D5C"
          emissiveIntensity={hovered ? 0.35 : 0.05}
        />
      </RoundedBox>
      <RoundedBox args={[0.2, 0.96, 0.2]} radius={0.04} smoothness={2} position={[0.28, 0.08, 0]}>
        <meshStandardMaterial
          color="#7966A9"
          roughness={0.35}
          emissive="#7966A9"
          emissiveIntensity={hovered ? 0.45 : 0.08}
        />
      </RoundedBox>
      <mesh position={[0.3, 0.82, 0.1]}>
        <octahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial
          color="#5EEAD4"
          roughness={0.25}
          emissive="#2DD4BF"
          emissiveIntensity={hovered ? 0.75 : 0.25}
        />
      </mesh>
    </group>
  );
}

/* Ambient non-blocking background depth props */
function AmbientDepthProp({
  basePos,
  depthSpeed,
  rotSpeed,
  phase,
  pointerRef,
  baseScale = 1,
  speedFactor = 1,
  children,
}) {
  const ref = useRef(null);
  useFrame((state, delta) => {
    const grp = ref.current;
    if (!grp) return;
    const t = state.clock.elapsedTime + phase;
    const px = pointerRef.current.x;
    const py = pointerRef.current.y;
    grp.position.x = THREE.MathUtils.lerp(grp.position.x, basePos[0] + px * depthSpeed, 0.05);
    grp.position.y = THREE.MathUtils.lerp(
      grp.position.y,
      basePos[1] + py * depthSpeed * 0.7 + Math.sin(t * 1.2 * speedFactor) * 0.22,
      0.05
    );
    grp.rotation.x += delta * rotSpeed[0] * speedFactor;
    grp.rotation.y += delta * rotSpeed[1] * speedFactor;
  });
  return (
    <group ref={ref} position={basePos} scale={baseScale}>
      {children}
    </group>
  );
}

function UniverseScene({ focusedLocation, onHover, onSelect }) {
  const pointerRef = useGlobalPointer();
  const { camera, size } = useThree();
  const isMobile = size.width < 768;
  const isTablet = size.width >= 768 && size.width < 1024;
  const baseScale = isMobile ? 0.76 : isTablet ? 0.9 : 1;
  const speedFactor = isMobile ? 0.72 : 1;
  const xSpread = isMobile ? 0.42 : isTablet ? 0.74 : 1;
  const ySpread = isMobile ? 1.15 : 1;

  const lookTarget = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const desiredCam = useMemo(() => new THREE.Vector3(0, 0, 8.2), []);
  const desiredLook = useMemo(() => new THREE.Vector3(0, 0, 0), []);

  useFrame((_, delta) => {
    const px = pointerRef.current.x;
    const py = pointerRef.current.y;
    const smooth = 1 - Math.exp(-3.4 * delta);

    if (focusedLocation) {
      desiredCam.set(
        focusedLocation.cameraPos[0] * xSpread + px * 0.22,
        focusedLocation.cameraPos[1] * ySpread + py * 0.16,
        focusedLocation.cameraPos[2] + (isMobile ? 2.0 : 0)
      );
      desiredLook.set(
        focusedLocation.targetPos[0] * xSpread,
        focusedLocation.targetPos[1] * ySpread,
        focusedLocation.targetPos[2]
      );
    } else {
      const defaultZ = isMobile ? 10.6 : isTablet ? 9.0 : 8.2;
      desiredCam.set(px * (isMobile ? 0.55 : 0.9), py * (isMobile ? 0.4 : 0.58), defaultZ);
      desiredLook.set(px * 0.22, py * 0.15, 0);
    }

    camera.position.lerp(desiredCam, smooth);
    lookTarget.lerp(desiredLook, smooth);
    camera.lookAt(lookTarget);
  });

  const locationRenderers = {
    'ai-assistant': <AIAssistantLocation />,
    'study-planner': <StudyPlannerLocation />,
    'task-manager': <TaskManagerLocation />,
    'focus-workspace': <FocusWorkspaceLocation />,
    analytics: <AnalyticsLocation />,
  };

  return (
    <>
      <fog attach="fog" args={['#F7F5EF', 9, 24]} />

      <hemisphereLight args={['#FFFDF7', '#D6DDD2', 0.9]} />
      <ambientLight intensity={0.65} color="#FFFDF7" />
      <directionalLight position={[6, 7, 5]} intensity={1.25} color="#FFE9C7" />
      <directionalLight position={[-6, -3, 3]} intensity={0.7} color="#C8BFE7" />
      <pointLight position={[0, 3, 2.5]} intensity={0.9} color="#99F6E4" distance={16} />

      <Sparkles
        count={isMobile ? 18 : 40}
        scale={[15 * xSpread, 10 * ySpread, 9]}
        size={isMobile ? 2.0 : 2.2}
        speed={0.22 * speedFactor}
        opacity={0.45}
        color="#F3D59B"
      />
      <Sparkles
        count={isMobile ? 12 : 30}
        scale={[13 * xSpread, 8 * ySpread, 7]}
        size={1.8}
        speed={0.28 * speedFactor}
        opacity={0.4}
        color="#C8BFE7"
      />

      {/* 5 Explorable Interactive 3D Locations */}
      {UNIVERSE_LOCATIONS.map((loc, idx) => (
        <InteractiveLocation
          key={loc.id}
          location={loc}
          posOverride={[loc.basePos[0] * xSpread, loc.basePos[1] * ySpread, loc.basePos[2]]}
          baseScale={baseScale}
          speedFactor={speedFactor}
          phase={idx * 1.3}
          pointerRef={pointerRef}
          isFocused={focusedLocation?.id === loc.id}
          onHover={onHover}
          onSelect={onSelect}
        >
          {locationRenderers[loc.id]}
        </InteractiveLocation>
      ))}

      {/* Far Atmospheric Depth Objects */}
      <AmbientDepthProp
        basePos={[-5.8 * xSpread, 3.2 * ySpread, -5.8]}
        depthSpeed={0.24}
        rotSpeed={[0.04, 0.08]}
        phase={0.7}
        pointerRef={pointerRef}
        baseScale={baseScale}
        speedFactor={speedFactor}
      >
        <Float speed={1.4} floatIntensity={0.2}>
          <mesh>
            <sphereGeometry args={[0.62, 28, 28]} />
            <meshStandardMaterial color="#C8BFE7" roughness={0.4} />
          </mesh>
          <mesh rotation={[Math.PI / 2.2, 0.15, 0]}>
            <torusGeometry args={[1.05, 0.05, 14, 48]} />
            <meshStandardMaterial color="#F3D59B" roughness={0.35} />
          </mesh>
        </Float>
      </AmbientDepthProp>

      <AmbientDepthProp
        basePos={[0.4 * xSpread, 3.7 * ySpread, -6.2]}
        depthSpeed={0.2}
        rotSpeed={[0.06, 0.1]}
        phase={2.5}
        pointerRef={pointerRef}
        baseScale={baseScale}
        speedFactor={speedFactor}
      >
        <mesh>
          <sphereGeometry args={[0.58, 24, 24]} />
          <meshPhysicalMaterial
            color="#E8E3F5"
            roughness={0.1}
            transmission={0.7}
            ior={1.36}
            transparent
            opacity={0.82}
          />
        </mesh>
      </AmbientDepthProp>

      <AmbientDepthProp
        basePos={[5.9 * xSpread, -2.7 * ySpread, -5.8]}
        depthSpeed={0.22}
        rotSpeed={[0.07, 0.05]}
        phase={4.1}
        pointerRef={pointerRef}
        baseScale={baseScale}
        speedFactor={speedFactor}
      >
        <mesh>
          <torusGeometry args={[0.74, 0.08, 14, 44]} />
          <meshStandardMaterial color="#A3B18A" roughness={0.45} />
        </mesh>
      </AmbientDepthProp>

      {/* Subtle Distant Architectural Halo */}
      <AmbientDepthProp
        basePos={[0, 0.3, -8.5]}
        depthSpeed={0.14}
        rotSpeed={[0.015, 0.025]}
        phase={1.0}
        pointerRef={pointerRef}
      >
        <mesh rotation={[0.45, 0.2, 0]}>
          <torusGeometry args={[4.4, 0.018, 12, 96]} />
          <meshStandardMaterial color="#A3B18A" roughness={0.5} transparent opacity={0.35} />
        </mesh>
      </AmbientDepthProp>
    </>
  );
}

export default function UniverseCanvas({ focusedLocation, onHover, onSelect }) {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  return (
    <Canvas
      dpr={isMobile ? [1, 1.25] : [1, 1.5]}
      camera={{ position: [0, 0, isMobile ? 10.6 : 8.2], fov: 46 }}
      gl={{
        antialias: !isMobile,
        alpha: true,
        powerPreference: isMobile ? 'default' : 'high-performance',
      }}
      style={{ background: 'transparent' }}
    >
      <UniverseScene
        focusedLocation={focusedLocation}
        onHover={onHover}
        onSelect={onSelect}
      />
    </Canvas>
  );
}
