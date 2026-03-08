import { useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';

// Generates a stable session ID per app launch (not persisted)
export function useSessionId(): string {
  const sessionIdRef = useRef<string>(uuidv4());
  return sessionIdRef.current;
}
