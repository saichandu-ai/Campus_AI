/**
 * Centralized backend connection status helper.
 * Ensures navbar, sidebar, Buddy AI, and workspace indicators all derive
 * from the same verified `/api/health` state.
 */
export function getBackendStatus(backendHealth) {
  if (!backendHealth || backendHealth.loading) {
    return {
      key: 'connecting',
      label: 'Connecting...',
      detail: 'Connecting to CampusAI backend...',
      badgeClass: 'border-[#294635]/12 bg-[#EEE9DD]/85 text-[#5C6B61]',
      dotClass: 'bg-[#8A978E] animate-pulse',
    };
  }

  if (!backendHealth.online) {
    return {
      key: 'offline',
      label: 'Backend Offline',
      detail: 'Backend Offline • Unable to reach the FastAPI backend',
      badgeClass: 'border-red-200 bg-red-100/90 text-red-800',
      dotClass: 'bg-red-500',
    };
  }

  if (backendHealth.mode === 'live') {
    return {
      key: 'live',
      label: 'Live',
      detail: `Gemini Live (${backendHealth.model || 'gemini-2.5-flash'})`,
      badgeClass: 'border-[#547D5C]/25 bg-[#DCE9DC]/90 text-[#294635]',
      dotClass: 'bg-[#547D5C]',
    };
  }

  return {
    key: 'demo',
    label: 'Demo Mode',
    detail: 'Demo Mode • FastAPI Connected (GEMINI_API_KEY not configured)',
    badgeClass: 'border-[#7966A9]/25 bg-[#E8E3F5]/90 text-[#5B4B8A]',
    dotClass: 'bg-[#7966A9]',
  };
}
