import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

function BuddyModel() {
  const groupRef = useRef(null);
  const headRef = useRef(null);
  const leftArmRef = useRef(null);
  const rightArmRef = useRef(null);
  const leftEyeRef = useRef(null);
  const rightEyeRef = useRef(null);

  const [hovered, setHovered] = useState(false);
  const bounceRef = useRef(0);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    // Click bounce decay
    if (bounceRef.current > 0.001) {
      bounceRef.current = THREE.MathUtils.lerp(bounceRef.current, 0, 0.08);
    } else {
      bounceRef.current = 0;
    }

    if (groupRef.current) {
      const targetY = state.pointer.x * 0.34;
      const targetX = -state.pointer.y * 0.16;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetY + bounceRef.current * 0.6,
        0.07
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetX,
        0.07
      );
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        -0.18 + Math.sin(bounceRef.current * Math.PI) * 0.32,
        0.14
      );
      const targetScale = hovered ? 1.06 : 1;
      groupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, 0.1)
      );
    }

    // Curious head tilt on hover + gentle idle nod
    if (headRef.current) {
      const targetHeadZ = hovered ? 0.1 : Math.sin(t * 1.4) * 0.03;
      headRef.current.rotation.z = THREE.MathUtils.lerp(
        headRef.current.rotation.z,
        targetHeadZ,
        0.08
      );
    }

    // Articulated arms: gentle idle sway + cheerful wave on hover/click
    if (leftArmRef.current && rightArmRef.current) {
      const leftTargetZ = hovered
        ? 0.45 + Math.sin(t * 7) * 0.18
        : 0.15 + Math.sin(t * 2) * 0.05;
      const rightTargetZ = hovered
        ? -0.45 - Math.sin(t * 7) * 0.18
        : -0.15 - Math.sin(t * 2) * 0.05;

      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(
        leftArmRef.current.rotation.z,
        leftTargetZ,
        0.12
      );
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(
        rightArmRef.current.rotation.z,
        rightTargetZ,
        0.12
      );
    }

    // Natural periodic blinking + happy squint on hover
    const cycle = t % 3.6;
    const isBlinking = cycle > 3.38 && cycle < 3.54;
    const targetScaleY = isBlinking ? 0.12 : hovered ? 0.78 : 1;
    const targetScaleX = hovered ? 1.15 : 1;

    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.scale.y = THREE.MathUtils.lerp(
        leftEyeRef.current.scale.y,
        targetScaleY,
        0.35
      );
      rightEyeRef.current.scale.y = THREE.MathUtils.lerp(
        rightEyeRef.current.scale.y,
        targetScaleY,
        0.35
      );
      leftEyeRef.current.scale.x = THREE.MathUtils.lerp(
        leftEyeRef.current.scale.x,
        targetScaleX,
        0.15
      );
      rightEyeRef.current.scale.x = THREE.MathUtils.lerp(
        rightEyeRef.current.scale.x,
        targetScaleX,
        0.15
      );
    }

    void delta;
  });

  return (
    <group
      ref={groupRef}
      position={[0, -0.18, 0]}
      onPointerOver={() => {
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={() => {
        bounceRef.current = 1;
      }}
    >
      <Float speed={2.2} rotationIntensity={0.08} floatIntensity={0.35}>
        {/* Head Group */}
        <group ref={headRef}>
          <RoundedBox args={[1.18, 0.92, 0.95]} radius={0.28} smoothness={4} position={[0, 0.72, 0]}>
            <meshStandardMaterial color="#F7F5EF" roughness={0.48} metalness={0.05} />
          </RoundedBox>

          {/* Soft Lavender-Dark Visor */}
          <RoundedBox args={[0.94, 0.56, 0.12]} radius={0.14} smoothness={4} position={[0, 0.72, 0.44]}>
            <meshStandardMaterial
              color="#26243B"
              roughness={0.25}
              metalness={0.15}
              emissive="#4C3F78"
              emissiveIntensity={hovered ? 0.42 : 0.25}
            />
          </RoundedBox>

          {/* Blinking Aqua Eyes */}
          <mesh ref={leftEyeRef} position={[-0.2, 0.74, 0.51]}>
            <capsuleGeometry args={[0.06, 0.09, 6, 14]} />
            <meshStandardMaterial
              color="#5EEAD4"
              emissive="#2DD4BF"
              emissiveIntensity={hovered ? 2.1 : 1.5}
            />
          </mesh>
          <mesh ref={rightEyeRef} position={[0.2, 0.74, 0.51]}>
            <capsuleGeometry args={[0.06, 0.09, 6, 14]} />
            <meshStandardMaterial
              color="#5EEAD4"
              emissive="#2DD4BF"
              emissiveIntensity={hovered ? 2.1 : 1.5}
            />
          </mesh>

          {/* Sage Headphones & Band */}
          <mesh position={[0, 0.88, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.62, 0.055, 12, 32, Math.PI]} />
            <meshStandardMaterial color="#547D5C" roughness={0.45} />
          </mesh>
          <mesh position={[-0.64, 0.72, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.18, 0.18, 0.12, 20]} />
            <meshStandardMaterial color="#547D5C" roughness={0.45} />
          </mesh>
          <mesh position={[0.64, 0.72, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.18, 0.18, 0.12, 20]} />
            <meshStandardMaterial color="#547D5C" roughness={0.45} />
          </mesh>

          {/* Antenna with Aqua Tip */}
          <mesh position={[0, 1.32, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.25, 12]} />
            <meshStandardMaterial color="#547D5C" roughness={0.48} />
          </mesh>
          <mesh position={[0, 1.48, 0]}>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshStandardMaterial
              color="#5EEAD4"
              emissive="#2DD4BF"
              emissiveIntensity={hovered ? 1.25 : 0.65}
            />
          </mesh>
        </group>

        {/* Sage Collar */}
        <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.36, 0.06, 12, 28]} />
          <meshStandardMaterial color="#547D5C" roughness={0.48} />
        </mesh>

        {/* Cream Body */}
        <RoundedBox args={[0.88, 0.82, 0.72]} radius={0.26} smoothness={4} position={[0, -0.2, 0]}>
          <meshStandardMaterial color="#EEE9DD" roughness={0.55} metalness={0.04} />
        </RoundedBox>

        {/* Articulated Left Arm */}
        <group ref={leftArmRef} position={[-0.56, -0.05, 0.06]}>
          <mesh position={[0, -0.16, 0]}>
            <capsuleGeometry args={[0.1, 0.26, 8, 14]} />
            <meshStandardMaterial color="#F7F5EF" roughness={0.52} />
          </mesh>
          <mesh position={[0, -0.34, 0.02]}>
            <sphereGeometry args={[0.105, 14, 14]} />
            <meshStandardMaterial color="#A3B18A" roughness={0.48} />
          </mesh>
        </group>

        {/* Articulated Right Arm */}
        <group ref={rightArmRef} position={[0.56, -0.05, 0.06]}>
          <mesh position={[0, -0.16, 0]}>
            <capsuleGeometry args={[0.1, 0.26, 8, 14]} />
            <meshStandardMaterial color="#F7F5EF" roughness={0.52} />
          </mesh>
          <mesh position={[0, -0.34, 0.02]}>
            <sphereGeometry args={[0.105, 14, 14]} />
            <meshStandardMaterial color="#A3B18A" roughness={0.48} />
          </mesh>
        </group>

        {/* Tiny Forest Study Book */}
        <group position={[0, -0.18, 0.44]} rotation={[-0.25, 0, 0]}>
          <RoundedBox args={[0.5, 0.34, 0.08]} radius={0.02} smoothness={2}>
            <meshStandardMaterial color="#294635" roughness={0.52} />
          </RoundedBox>
          <RoundedBox args={[0.44, 0.28, 0.09]} radius={0.01} smoothness={2} position={[0, 0, 0.01]}>
            <meshStandardMaterial color="#F7F5EF" roughness={0.7} />
          </RoundedBox>
        </group>

        {/* Orbiting Pastel Star */}
        <Float speed={hovered ? 4.5 : 3} floatIntensity={0.4} rotationIntensity={0.4}>
          <mesh position={[-1.08, 1.05, 0.2]} rotation={[0.3, 0.4, 0.2]}>
            <octahedronGeometry args={[0.14, 0]} />
            <meshStandardMaterial color="#C8BFE7" roughness={0.32} emissive="#7966A9" emissiveIntensity={hovered ? 0.35 : 0.05} />
          </mesh>
        </Float>

        {/* Orbiting Mini Book */}
        <Float speed={hovered ? 4 : 2.6} floatIntensity={0.35} rotationIntensity={0.35}>
          <mesh position={[1.05, 0.15, 0.25]} rotation={[0.4, -0.3, 0.5]}>
            <boxGeometry args={[0.2, 0.26, 0.07]} />
            <meshStandardMaterial color="#547D5C" roughness={0.48} />
          </mesh>
        </Float>

        {/* Orbiting Mini Lavender Pencil */}
        <Float speed={hovered ? 3.8 : 2.4} floatIntensity={0.32} rotationIntensity={0.3}>
          <group position={[0.98, 1.05, -0.1]} rotation={[0.3, 0.2, -0.65]}>
            <mesh>
              <cylinderGeometry args={[0.04, 0.04, 0.36, 12]} />
              <meshStandardMaterial color="#C8BFE7" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.22, 0]}>
              <coneGeometry args={[0.04, 0.1, 12]} />
              <meshStandardMaterial color="#EEE9DD" roughness={0.6} />
            </mesh>
          </group>
        </Float>
      </Float>
    </group>
  );
}

export default function Companion3DCanvas() {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  return (
    <Canvas
      dpr={isMobile ? [1, 1.25] : [1, 1.5]}
      camera={{ position: [0, 0.35, 3.8], fov: 38 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: isMobile ? 'default' : 'high-performance',
      }}
      style={{ background: 'transparent' }}
    >
      <ambientLight intensity={1.15} color="#FFFDF8" />
      <directionalLight position={[3, 4, 4]} intensity={1.15} color="#FFF9EE" />
      <directionalLight position={[-3, 1, 2]} intensity={0.55} color="#D8CEF0" />
      <BuddyModel />
    </Canvas>
  );
}
