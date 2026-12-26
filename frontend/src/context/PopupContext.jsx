import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const PopupContext = createContext(null);

export function PopupProvider({ children }) {
  const [activePopup, setActivePopup] = useState(null); // { type, payload }
  const [isClosing, setIsClosing] = useState(false);
  const [hovered3D, setHovered3D] = useState(null);
  const [focusedLocation, setFocusedLocation] = useState(null);

  const closePopup = useCallback(() => {
    setFocusedLocation(null);
    setActivePopup((current) => {
      if (!current) return null;
      setIsClosing(true);
      setTimeout(() => {
        setActivePopup(null);
        setIsClosing(false);
      }, 170);
      return current;
    });
  }, []);

  const openPopup = useCallback((type, payload = null) => {
    setIsClosing(false);
    setHovered3D(null);
    setActivePopup({ type, payload });
  }, []);

  const focusLocation = useCallback(
    (locationMeta) => {
      setIsClosing(false);
      setHovered3D(null);
      setFocusedLocation(locationMeta);
      setActivePopup({ type: locationMeta.popupType, payload: locationMeta });
    },
    []
  );

  const returnToUniverse = useCallback(() => {
    closePopup();
  }, [closePopup]);

  useEffect(() => {
    if (!activePopup && !focusedLocation) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closePopup();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePopup, focusedLocation, closePopup]);

  return (
    <PopupContext.Provider
      value={{
        activePopup,
        isClosing,
        openPopup,
        closePopup,
        hovered3D,
        setHovered3D,
        focusedLocation,
        setFocusedLocation,
        focusLocation,
        returnToUniverse,
      }}
    >
      {children}
    </PopupContext.Provider>
  );
}

export function usePopup() {
  const ctx = useContext(PopupContext);
  if (!ctx) {
    throw new Error('usePopup must be used inside PopupProvider');
  }
  return ctx;
}
