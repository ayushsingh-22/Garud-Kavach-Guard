import React, { useState, useEffect, useRef, useCallback } from 'react'
import { getWsUrl, isDemo } from './apiConfig'

// ─── Config ───────────────────────────────────────────────────────────────────
const PING_INTERVAL_MS = 60_000 // send location every 60s when clocked in

// ─── Screens ──────────────────────────────────────────────────────────────────
import Dashboard    from './screens/Dashboard.jsx'
import IncidentForm from './screens/IncidentForm.jsx'
import ShiftSchedule from './screens/ShiftSchedule.jsx'
import TokenEntry   from './screens/TokenEntry.jsx'
import Profile      from './screens/Profile.jsx'
import Shell        from './components/Shell.jsx'

// ─── WebSocket context ────────────────────────────────────────────────────────
import { WSContext } from './context'
export { WSContext }

const initialTheme = () =>
  localStorage.getItem('guard_theme') ||
  (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

const applyTheme = (theme) => {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#0f172a' : '#ffffff')
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  return isDemo ? <DemoApp /> : <LiveApp />
}

function DemoApp() {
  const [theme, setTheme] = useState(initialTheme)
  const [clockInAt, setClockInAt] = useState(null)
  const [sosTime, setSosTime] = useState(null)
  const [report, setReport] = useState(null)
  useEffect(() => {
    applyTheme(theme)
    document.title = 'Guard Demo | Garud Kavach'
  }, [theme])

  const clockedIn = Boolean(clockInAt)
  const ctx = {
    clockedIn, clockInAt, report, setReport,
    lastPos: clockedIn ? { lat: 12.9716, lng: 77.5946, at: clockInAt } : null,
    clockIn: () => setClockInAt(new Date()),
    clockOut: () => setClockInAt(null),
    sosTime, sosSent: Boolean(sosTime),
    sendSOS: () => setSosTime(new Date().toLocaleTimeString()),
    clearSosSent: () => setSosTime(null),
  }
  return <GuardScreens ctx={ctx} theme={theme}
    toggleTheme={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
    handleLogout={() => window.location.assign('/')} />
}

function LiveApp() {
  const [theme, setTheme] = useState(initialTheme)
  const [token, setToken] = useState(() =>
    new URLSearchParams(window.location.search).get('license') ||
    localStorage.getItem('guard_license') || ''
  )
  const [wsState, setWsState]       = useState('disconnected') // disconnected | connecting | open
  const [clockedIn, setClockedIn]   = useState(false)
  const [clockInAt, setClockInAt]   = useState(null)
  const [lastPos, setLastPos]       = useState(null)
  const [sosSent, setSosSent]       = useState(false)
  const [sosTime, setSosTime]       = useState(null)
  const wsRef          = useRef(null)
  const pingTimer       = useRef(null)
  const reconnectTimer  = useRef(null)

  // Persist token
  useEffect(() => {
    if (token) localStorage.setItem('guard_license', token)
  }, [token])

  // Apply theme
  useEffect(() => {
    applyTheme(theme)
    localStorage.setItem('guard_theme', theme)
  }, [theme])

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark')

  const handleLogout = () => {
    localStorage.removeItem('guard_license')
    setToken('')
    window.location.reload()
  }

  // ── WebSocket management ────────────────────────────────────────────────────
  const sendMsg = useCallback((msg) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg))
      return true
    }
    return false
  }, [])

  // Safely dispose a WebSocket without triggering "closed before connection" warnings.
  // For CONNECTING sockets we must wait until open before closing.
  const disposeWs = useCallback((ws) => {
    if (!ws) return
    ws.onmessage = null
    ws.onerror   = null
    ws.onclose   = null
    if (ws.readyState === WebSocket.CONNECTING) {
      ws.onopen = () => ws.close()
    } else {
      ws.onopen = null
      ws.close()
    }
  }, [])

  const connect = useCallback(() => {
    if (!token) return
    clearTimeout(reconnectTimer.current)
    disposeWs(wsRef.current)
    wsRef.current = null
    setWsState('connecting')

    const ws = new WebSocket(`${getWsUrl()}/ws/guard?license=${encodeURIComponent(token)}`)

    ws.onopen = () => {
      if (wsRef.current !== ws) return
      setWsState('open')
    }
    ws.onclose = (e) => {
      if (wsRef.current !== ws) return
      setWsState('disconnected')
      clearInterval(pingTimer.current)
      // Close code 4001 = auth failure (token missing/invalid).
      // Clear the stored token so the guard is taken back to TokenEntry.
      // Any other close code = network/server issue — reconnect after 5s.
      if (e.code === 4001) {
        localStorage.removeItem('guard_license')
        setToken('')
        return
      }
      reconnectTimer.current = setTimeout(() => connect(), 5000)
    }
    ws.onerror = () => ws.close()

    wsRef.current = ws
  }, [token, disposeWs])

  useEffect(() => {
    if (token) connect()
    return () => {
      clearTimeout(reconnectTimer.current)
      clearInterval(pingTimer.current)
      disposeWs(wsRef.current)
      wsRef.current = null
    }
  }, [connect, token, disposeWs])

  // ── Location helpers ────────────────────────────────────────────────────────
  const getCurrentPos = () =>
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'))
        return
      }
      navigator.geolocation.getCurrentPosition(
        p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, at: new Date() }),
        err => reject(err),
        { enableHighAccuracy: true, timeout: 10000 }
      )
    })

  // ── Clock In ────────────────────────────────────────────────────────────────
  const clockIn = useCallback(async () => {
    let pos = { lat: 0, lng: 0 }
    try { pos = await getCurrentPos() } catch (_) { /* use 0,0 if denied */ }
    setLastPos(pos)
    sendMsg({ type: 'clockin', lat: pos.lat, lng: pos.lng, timestamp: new Date().toISOString() })
    setClockedIn(true)
    setClockInAt(new Date())

    // Start pinging location every 60s
    clearInterval(pingTimer.current)
    pingTimer.current = setInterval(async () => {
      let p = { lat: 0, lng: 0 }
      try { p = await getCurrentPos() } catch (_) {}
      setLastPos(p)
      sendMsg({ type: 'location', lat: p.lat, lng: p.lng, timestamp: new Date().toISOString() })
    }, PING_INTERVAL_MS)
  }, [sendMsg])

  // ── Clock Out ───────────────────────────────────────────────────────────────
  const clockOut = useCallback(async () => {
    clearInterval(pingTimer.current)
    let pos = lastPos || { lat: 0, lng: 0 }
    try { pos = await getCurrentPos() } catch (_) {}
    sendMsg({ type: 'clockout', lat: pos.lat, lng: pos.lng, timestamp: new Date().toISOString() })
    setClockedIn(false)
    setClockInAt(null)
  }, [sendMsg, lastPos])

  // ── SOS ──────────────────────────────────────────────────────────────────────
  const sendSOS = useCallback(async () => {
    let pos = lastPos || { lat: 0, lng: 0 }
    try { pos = await getCurrentPos() } catch (_) {}
    sendMsg({ type: 'sos', lat: pos.lat, lng: pos.lng, timestamp: new Date().toISOString() })
    setSosSent(true)
    setSosTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }))
  }, [sendMsg, lastPos])

  const clearSosSent = useCallback(() => {
    setSosSent(false)
    setSosTime(null)
  }, [])

  // ── Token setup screen ──────────────────────────────────────────────────────
  if (!token) {
    return <TokenEntry onToken={t => setToken(t)} theme={theme} toggleTheme={toggleTheme} />
  }

  const ctx = { wsState, clockedIn, clockInAt, lastPos, clockIn, clockOut, sendSOS, sendMsg, token, sosSent, sosTime, clearSosSent }

  return <GuardScreens ctx={ctx} theme={theme} toggleTheme={toggleTheme} handleLogout={handleLogout} />
}

function GuardScreens({ ctx, theme, toggleTheme, handleLogout }) {
  const [screen, setScreen] = useState('dashboard')
  useEffect(() => { window.scrollTo(0, 0) }, [screen])
  const home = () => setScreen('dashboard')

  return (
    <WSContext.Provider value={ctx}>
      <Shell screen={screen} setScreen={setScreen} theme={theme} toggleTheme={toggleTheme} onLogout={handleLogout}>
        {screen === 'dashboard' && <Dashboard onNav={setScreen} />}
        {screen === 'incident'  && <IncidentForm onDemoReport={ctx.setReport} onBack={home} />}
        {screen === 'shifts'    && <ShiftSchedule />}
        {screen === 'profile'   && <Profile onLogout={handleLogout} />}
      </Shell>
    </WSContext.Provider>
  )
}
