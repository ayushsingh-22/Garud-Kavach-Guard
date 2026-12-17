import React, { useEffect, useState } from 'react'
import apiConfig, { isDemo } from '../apiConfig'
import Icon from '../components/Icon.jsx'

const DAY   = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const fmtDate = (s) => {
  const d = new Date(s)
  return `${DAY[d.getDay()]}, ${d.getDate()} ${MONTH[d.getMonth()]}`
}
const fmtTime = (s) => new Date(s).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
const durationHrs = (start, end) => {
  const diff = (new Date(end) - new Date(start)) / 3_600_000
  return diff > 0 ? `${diff.toFixed(1)}h` : '—'
}

const shiftStatus = (shift) => {
  const now   = new Date()
  const start = new Date(shift.start_time)
  const end   = new Date(shift.end_time)
  if (now >= start && now <= end) return { label: 'Active',    tone: 'success' }
  if (now < start)               return { label: 'Upcoming',  tone: 'warning' }
  return                                { label: 'Completed', tone: 'muted' }
}

// Human-friendly "starts in" text for the next shift.
const startsIn = (s) => {
  const mins = Math.round((new Date(s) - new Date()) / 60_000)
  if (mins < 60) return `Starts in ${Math.max(mins, 1)} min`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `Starts in ${hrs} hr${hrs > 1 ? 's' : ''}`
  const days = Math.round(hrs / 24)
  return `Starts in ${days} day${days > 1 ? 's' : ''}`
}

// ── Sub-components ─────────────────────────────────────────────────────────────
function Section({ label, count, children }) {
  return (
    <section className="section">
      <p className="section-label">{label}<span className="section-count">{count}</span></p>
      <div className="card-grid">{children}</div>
    </section>
  )
}

function ShiftCard({ shift }) {
  const st = shiftStatus(shift)
  const isCompleted = st.label === 'Completed'
  return (
    <article className={`card shift-card tone-${st.tone} ${isCompleted ? 'done' : ''}`}>
      <div className="shift-head">
        <p className="shift-client">{shift.client_name || 'Assignment'}</p>
        <span className={`pill tone-${st.tone}`}><span className="dot" />{st.label}</span>
      </div>
      <div className="shift-meta">
        <span><Icon name="calendar" size={15} />{fmtDate(shift.start_time)}</span>
        <span><Icon name="clock" size={15} />{fmtTime(shift.start_time)} – {fmtTime(shift.end_time)}</span>
      </div>
      <div className="shift-foot">
        <span>Scheduled <strong>{durationHrs(shift.start_time, shift.end_time)}</strong></span>
        {isCompleted && shift.actual_hours > 0 && (
          <span>Logged <strong className="text-success">{shift.actual_hours}h</strong></span>
        )}
      </div>
    </article>
  )
}

function MiniStat({ icon, tone, label, value }) {
  return (
    <div className="card stat stat-sm">
      <span className={`icon-tile tone-${tone}`}><Icon name={icon} size={18} /></span>
      <div className="stat-body">
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
      </div>
    </div>
  )
}

// ── Main screen ────────────────────────────────────────────────────────────────
function sampleShifts() {
  const hour = 3_600_000
  const start = Math.floor(Date.now() / hour) * hour - hour
  return ['Lakeview Plaza', 'Orchid Tech Park', 'Orchid Tech Park', 'Lakeview Plaza'].map((client_name, id) => {
    const time = start + (id - 1) * 24 * hour
    return { id, client_name, start_time: new Date(time).toISOString(),
      end_time: new Date(time + 8 * hour).toISOString(), actual_hours: id === 0 ? 8 : 0 }
  })
}

export default function ShiftSchedule() {
  const [shifts,  setShifts]  = useState(isDemo ? sampleShifts : [])
  const [loading, setLoading] = useState(!isDemo)
  const [error,   setError]   = useState('')

  useEffect(() => {
    if (isDemo) return
    const license = localStorage.getItem('guard_license') || ''
    const load = () => {
      fetch(`${apiConfig.apiUrl}/api/guard/shifts`, {
        headers: { 'X-Guard-License': license },
      })
        .then(r => { if (!r.ok) throw new Error(r.status); return r.json() })
        .then(d  => { setShifts(Array.isArray(d) ? d : []); setError(''); setLoading(false) })
        .catch(()  => { setError('Could not load shifts. Check your connection.'); setLoading(false) })
    }
    load()
    // Refresh every 60 s so status (Active/Upcoming/Completed) updates without reload.
    const iv = setInterval(load, 60_000)
    return () => clearInterval(iv)
  }, [])

  const now       = new Date()
  const active    = shifts.filter(s => now >= new Date(s.start_time) && now <= new Date(s.end_time))
  const upcoming  = shifts.filter(s => now < new Date(s.start_time)).sort((a, b) => new Date(a.start_time) - new Date(b.start_time))
  const completed = shifts.filter(s => now > new Date(s.end_time)).sort((a, b) => new Date(b.start_time) - new Date(a.start_time))
  const nextShift = upcoming[0]
  const hoursLogged = completed.reduce((sum, s) => sum + (Number(s.actual_hours) || 0), 0)

  if (loading) {
    return <div className="loading-block"><span className="spinner" /><p>Loading shifts…</p></div>
  }

  return (
    <div className="stack">
      {error && <div className="alert tone-danger" role="alert"><Icon name="alert" size={18} />{error}</div>}

      <div className="stat-grid stat-grid-4">
        <MiniStat icon="zap" tone="success" label="Active" value={active.length} />
        <MiniStat icon="calendar" tone="warning" label="Upcoming" value={upcoming.length} />
        <MiniStat icon="history" tone="info" label="Completed" value={completed.length} />
        <MiniStat icon="clock" tone="violet" label="Hours logged" value={`${hoursLogged}h`} />
      </div>

      {!error && shifts.length === 0 && (
        <div className="card empty">
          <span className="icon-tile icon-tile-lg tone-muted"><Icon name="calendar" size={26} /></span>
          <h2>No shifts yet</h2>
          <p>HR will assign your shifts here.</p>
        </div>
      )}

      {nextShift && (
        <div className="next-shift">
          <div className="next-shift-main">
            <p className="next-shift-label"><Icon name="zap" size={14} />Next shift · {startsIn(nextShift.start_time)}</p>
            <p className="next-shift-client">{nextShift.client_name || 'Assignment'}</p>
            <p className="next-shift-time">
              {fmtDate(nextShift.start_time)} · {fmtTime(nextShift.start_time)} – {fmtTime(nextShift.end_time)}
            </p>
          </div>
          <div className="next-shift-dur">
            <span>{durationHrs(nextShift.start_time, nextShift.end_time)}</span>
            <small>duration</small>
          </div>
        </div>
      )}

      {active.length > 0 && (
        <Section label="Active now" count={active.length}>
          {active.map(s => <ShiftCard key={s.id} shift={s} />)}
        </Section>
      )}
      {upcoming.length > 0 && (
        <Section label="Upcoming" count={upcoming.length}>
          {upcoming.map(s => <ShiftCard key={s.id} shift={s} />)}
        </Section>
      )}
      {completed.length > 0 && (
        <Section label="Completed" count={completed.length}>
          {completed.map(s => <ShiftCard key={s.id} shift={s} />)}
        </Section>
      )}
    </div>
  )
}
