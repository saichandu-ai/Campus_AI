import { useEffect, useState } from 'react';
import { useCampus } from '../context/CampusContext';

function checkWebGLSupport() {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

/**
 * Determines whether interactive Three.js 3D scenes should be mounted.
 * Respects both OS reduced-motion and user's in-app reducedMotion preference.
 */
export function use3DCapability() {
  const { preferences } = useCampus();
  const [hardwareReady, setHardwareReady] = useState(false);

  useEffect(() => {
    const evaluate = () => {
      const osReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const hasEnoughCores =
        typeof navigator.hardwareConcurrency !== 'number' ||
        navigator.hardwareConcurrency >= 2;
      const hasWebGL = checkWebGLSupport();

      setHardwareReady(!osReducedMotion && hasEnoughCores && hasWebGL);
    };

    evaluate();
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener?.('change', evaluate);
    return () => mq.removeEventListener?.('change', evaluate);
  }, []);

  return hardwareReady && !preferences?.reducedMotion;
}
