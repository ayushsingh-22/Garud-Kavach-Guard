import { createContext } from 'react'

// Shared guard session state (connection, duty, location, SOS).
export const WSContext = createContext(null)

export function connectionInfo(wsState, demo) {
  if (demo) return { label: 'Demo mode', tone: 'info' }
  if (wsState === 'open') return { label: 'Connected', tone: 'success' }
  if (wsState === 'connecting') return { label: 'Connecting…', tone: 'warning' }
  return { label: 'Offline', tone: 'danger' }
}

export const hasFix = (pos) => Boolean(pos && (pos.lat !== 0 || pos.lng !== 0))
