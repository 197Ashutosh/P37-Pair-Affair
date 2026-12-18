export function isMockModeEnabled(): boolean {
  const raw = import.meta.env.VITE_MOCK_MODE;
  if (raw === undefined || raw === '') {
    return true;
  }
  return String(raw).toLowerCase() === 'true';
}

export function useMockMode() {
  const mockMode = isMockModeEnabled();
  return {
    mockMode,
    apiUrl: (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:8000',
    wsUrl: (import.meta.env.VITE_WS_URL as string | undefined) || 'ws://localhost:8000/ws',
  };
}
