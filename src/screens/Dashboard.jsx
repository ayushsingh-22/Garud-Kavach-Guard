import React, { useContext, useEffect, useState } from 'react'
import { isDemo } from '../apiConfig'
import { WSContext, connectionInfo, hasFix } from '../context'
import Icon from '../components/Icon.jsx'
import SosButton from '../components/SosButton.jsx'

const fmtClock = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

function Elapsed({ since }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(iv)
  }, [])
  const secs = Math.max(0, Math.floor((now - new Date(since).getTime()) / 1000))
  const pad = (n) => String(n).padStart(2, '0')
  return <>{pad(Math.floor(secs / 3600))}:{pad(Math.floor(secs / 60) % 60)}:{pad(secs % 60)}</>
}

function Stat({ icon, tone, label, value, sub }) {
  return (
    <div className="card stat">
      <span className={`icon-tile tone-${tone}`}><Icon name={icon} size={20} /></span>
      <div className="stat-body">
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
        {sub && <p className="stat-sub">{sub}</p>}
      </div>
    </div>
  )
}

function ActionRow({ icon, tone, title, sub, onClick }) {
  return (
    <button type="button" className="action-row" onClick={onClick}>
      <span className={`icon-tile tone-${tone}`}><Icon name={icon} size={20} /></span>
      <span className="action-text">
        <span className="action-title">{title}</span>
        <span className="action-sub">{sub}</span>
      </span>
      <Icon name="chevronRight" size={18} className="action-chevron" />
    </button>
  )
}

export default function Dashboard({ onNav }) {
  const { report, wsState, clockedIn, clockInAt, lastPos, clockIn, clockOut } = useContext(WSContext)
  const [loading, setLoading] = useState(false)
  const conn = connectionInfo(wsState, isDemo)
  const online = isDemo || wsState === 'open'
  const fix = hasFix(lastPos)

  const handleClockToggle = async () => {
    setLoading(true)
    try {
      if (clockedIn) await clockOut()
      else await clockIn()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="stack">
      <div className="dash-hero">
        {/* ── Duty card ── */}
        <section className={`card duty-card ${clockedIn ? 'on' : ''}`}>
          <div className="duty-top">
            <span className={`pill ${clockedIn ? 'tone-success' : 'tone-muted'}`}>
              <span className={`dot ${clockedIn ? 'live' : ''}`} />{clockedIn ? 'On duty' : 'Off duty'}
            </span>
            {clockedIn && clockInAt && <span className="duty-since">Since {fmtClock(new Date(clockInAt))}</span>}
          </div>

          {clockedIn && clockInAt ? (
            <>
              <p className="duty-timer" aria-label="Time on shift"><Elapsed since={clockInAt} /></p>
              <p className="duty-copy">
                {isDemo
                  ? 'On duty at Orchid Tech Park. Try reporting an incident.'
                  : 'Your location is shared with the control room every minute.'}
              </p>
            </>
          ) : (
            <>
              <h2 className="duty-heading">Ready to start your shift?</h2>
              <p className="duty-copy">
                {isDemo
                  ? 'Clock in at Orchid Tech Park to preview location tracking.'
                  : 'Clock in to start your shift and share your location with the control room.'}
              </p>
            </>
          )}

          <button
            type="button"
            onClick={handleClockToggle}
            disabled={loading || !online}
            className={`btn btn-lg btn-block ${clockedIn ? 'btn-outline' : 'btn-success'}`}
          >
            {loading
              ? <span className={`spinner ${clockedIn ? '' : 'spinner-light'}`} />
              : <><Icon name={clockedIn ? 'stop' : 'play'} size={18} />{clockedIn ? 'Clock out' : 'Clock in'}</>}
          </button>
          {!online && (
            <p className="inline-note tone-warning">
              <Icon name="wifiOff" size={14} />Waiting for connection before you can clock in…
            </p>
          )}
        </section>

        {/* ── Emergency card ── */}
        <section className="card sos-card">
          <div className="card-head">
            <span className="icon-tile tone-danger"><Icon name="siren" size={20} /></span>
            <div>
              <h2 className="card-title">Emergency</h2>
              <p className="card-sub">Alert the control room with your live location.</p>
            </div>
          </div>
          <SosButton />
        </section>
      </div>

      {/* ── Status stats ── */}
      <div className="stat-grid">
        <Stat icon={online ? 'wifi' : 'wifiOff'} tone={conn.tone} label="Connection" value={conn.label}
          sub={isDemo ? 'Simulated' : online ? 'Live link to control room' : 'Retrying automatically'} />
        <Stat icon="navigation" tone={clockedIn ? 'success' : 'muted'} label="Location sharing"
          value={clockedIn ? 'Active' : 'Paused'} sub={clockedIn ? 'Every 60 seconds' : 'Starts when you clock in'} />
        <Stat icon="clock" tone="info" label="Last location fix"
          value={fix && lastPos.at ? fmtClock(new Date(lastPos.at)) : '—'}
          sub={fix ? 'GPS position received' : lastPos ? 'Location unavailable' : 'No fix yet'} />
      </div>

      {report && (
        <div className="card demo-report" role="status">
          <span className="pill tone-info">Demo report saved · {report.severity}</span>
          <p className="demo-report-title">{report.title}</p>
          {(report.description || report.photoPreview) && (
            <details>
              <summary>View details</summary>
              <p>{report.description}</p>
              {report.photoPreview && <img src={report.photoPreview} alt="Incident attachment" />}
            </details>
          )}
        </div>
      )}

      <div className="grid-2">
        {/* ── Location ── */}
        <section className="card">
          <div className="card-head">
            <span className="icon-tile tone-accent"><Icon name="pin" size={20} /></span>
            <div>
              <h2 className="card-title">{isDemo ? 'Sample location' : 'Last known location'}</h2>
              <p className="card-sub">
                {fix ? 'Shared with the control room' : lastPos ? 'Allow location access in your browser' : 'Clock in to share your location'}
              </p>
            </div>
          </div>
          {fix ? (
            <>
              <div className="coords">
                <div><p className="coord-label">Latitude</p><p className="coord-value">{lastPos.lat.toFixed(5)}</p></div>
                <div><p className="coord-label">Longitude</p><p className="coord-value">{lastPos.lng.toFixed(5)}</p></div>
              </div>
              <a className="btn btn-outline btn-block" href={`https://www.google.com/maps?q=${lastPos.lat},${lastPos.lng}`}
                target="_blank" rel="noopener noreferrer">
                <Icon name="external" size={16} />Open in Google Maps
              </a>
            </>
          ) : (
            <div className="empty-mini">
              <Icon name="pin" size={22} />
              <p>{lastPos ? 'Location permission denied or unavailable.' : 'No location shared yet.'}</p>
            </div>
          )}
        </section>

        {/* ── Quick actions ── */}
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: '0.5rem' }}>Quick actions</h2>
          <div className="action-list">
            <ActionRow icon="alert" tone="warning" title="Report incident" sub="Log an issue with a photo" onClick={() => onNav('incident')} />
            <ActionRow icon="calendar" tone="info" title="My shifts" sub="Upcoming and past assignments" onClick={() => onNav('shifts')} />
            <ActionRow icon="user" tone="violet" title="My profile" sub="License, contact and pay" onClick={() => onNav('profile')} />
          </div>
        </section>
      </div>
    </div>
  )
}
