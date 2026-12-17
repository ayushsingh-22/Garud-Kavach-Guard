import React, { useContext, useEffect, useState } from 'react'
import { WSContext } from '../context'
import apiConfig, { isDemo } from '../apiConfig'
import Icon from '../components/Icon.jsx'

function InfoRow({ icon, label, value, tone }) {
  return (
    <div className="info-row">
      <span className="info-icon"><Icon name={icon} size={18} /></span>
      <div className="info-content">
        <p className="info-label">{label}</p>
        <p className={`info-value ${tone ? `text-${tone}` : ''}`}>{value || '—'}</p>
      </div>
    </div>
  )
}

const fmtDate = (s) => {
  if (!s) return '—'
  const d = new Date(s)
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

// Days until license expiry → tone + note.
function expiryInfo(s) {
  if (!s) return null
  const days = Math.ceil((new Date(s) - new Date()) / 86_400_000)
  if (days < 0) return { tone: 'danger', note: 'Expired — contact HR' }
  if (days <= 30) return { tone: 'warning', note: `Expires in ${days} day${days === 1 ? '' : 's'}` }
  return null
}

export default function Profile({ onLogout }) {
  const { clockedIn } = useContext(WSContext)
  const [profile, setProfile] = useState(isDemo ? {
    name: 'Aarav Shah', status: 'active', phone: '+91 XXXXX 00124',
    email: 'aarav@example.com', address: 'Bengaluru, Karnataka',
    license_no: 'DEMO-0124', license_expiry: '2032-06-30', hourly_rate: 180,
  } : null)
  const [loading, setLoading] = useState(!isDemo)
  const [error, setError] = useState('')
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    if (isDemo) return
    const license = localStorage.getItem('guard_license') || ''
    fetch(`${apiConfig.apiUrl}/api/guard/profile`, {
      headers: { 'X-Guard-License': license },
    })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json() })
      .then(d => { setProfile(d); setLoading(false) })
      .catch(() => { setError('Could not load profile.'); setLoading(false) })
  }, [])

  const initials = profile?.name
    ? profile.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : 'GK'

  if (loading) {
    return <div className="loading-block"><span className="spinner" /><p>Loading profile…</p></div>
  }

  const active = profile?.status === 'active'
  const expiry = expiryInfo(profile?.license_expiry)

  return (
    <div className="stack">
      {error && <div className="alert tone-danger" role="alert"><Icon name="alert" size={18} />{error}</div>}

      {profile && (
        <>
          <section className="card profile-hero">
            <div className="profile-avatar-wrapper">
              {profile.photo_url && !imgFailed ? (
                <img
                  src={profile.photo_url}
                  alt={profile.name}
                  className="profile-avatar"
                  crossOrigin="anonymous"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <div className="profile-avatar profile-avatar-fallback">{initials}</div>
              )}
              <span className={`profile-status-dot ${active ? 'active' : 'inactive'}`} />
            </div>
            <div className="profile-id">
              <h2 className="profile-name">{profile.name}</h2>
              <p className="profile-role">Security Guard{profile.license_no ? ` · ${profile.license_no}` : ''}</p>
              <div className="profile-badges">
                <span className={`pill ${active ? 'tone-success' : 'tone-warning'}`}>
                  <span className="dot" />{active ? 'Active' : (profile.status || 'Unknown')}
                </span>
                <span className={`pill ${clockedIn ? 'tone-success' : 'tone-muted'}`}>
                  <span className="dot" />{clockedIn ? 'On duty' : 'Off duty'}
                </span>
              </div>
            </div>
          </section>

          {expiry && (
            <div className={`alert tone-${expiry.tone}`} role="status">
              <Icon name="alert" size={18} />
              <span><strong>License {expiry.tone === 'danger' ? 'expired' : 'expiring soon'}.</strong> {expiry.note}.</span>
            </div>
          )}

          <div className="grid-2">
            <section className="card">
              <p className="section-label">Personal information</p>
              <InfoRow icon="phone" label="Phone" value={profile.phone} />
              <InfoRow icon="mail" label="Email" value={profile.email} />
              <InfoRow icon="pin" label="Address" value={profile.address} />
            </section>

            <section className="card">
              <p className="section-label">License &amp; pay</p>
              <InfoRow icon="idCard" label="License no." value={profile.license_no} />
              <InfoRow icon="calendar" label="License expiry" value={fmtDate(profile.license_expiry)} tone={expiry?.tone} />
              <InfoRow icon="rupee" label="Hourly rate" value={profile.hourly_rate ? `₹${profile.hourly_rate}/hr` : '—'} />
            </section>
          </div>
        </>
      )}

      <button type="button" onClick={onLogout} className="btn btn-danger-outline btn-block logout-btn">
        <Icon name="logout" size={18} />
        {isDemo ? 'Exit demo' : 'Log out'}
      </button>
    </div>
  )
}
