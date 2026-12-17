import React, { useState, useRef } from 'react'
import imageCompression from 'browser-image-compression'
import apiConfig, { isDemo } from '../apiConfig'
import Icon from '../components/Icon.jsx'

const SEVERITIES = [
  { value: 'low',    label: 'Low',    hint: 'Minor, no risk',     tone: 'success' },
  { value: 'medium', label: 'Medium', hint: 'Needs attention',    tone: 'warning' },
  { value: 'high',   label: 'High',   hint: 'Urgent response',    tone: 'orange'  },
  { value: 'sos',    label: 'SOS',    hint: 'Danger to life',     tone: 'danger'  },
]

export default function IncidentForm({ onBack, onDemoReport }) {
  const [form, setForm] = useState(isDemo ? {
    title: 'Gate B light outage', description: 'The entry light is out. Maintenance has been informed.', severity: 'medium',
  } : { title: '', description: '', severity: 'medium' })
  const [photo, setPhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef()

  const handlePhoto = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setPhoto(file)
    const reader = new FileReader()
    reader.onload = (ev) => setPhotoPreview(ev.target.result)
    reader.readAsDataURL(file)
  }

  const clearPhoto = () => {
    setPhoto(null)
    setPhotoPreview(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) { setError('Please add a short title.'); return }
    if (isDemo) {
      onDemoReport({ ...form, title: form.title.trim(), photoPreview })
      onBack()
      return
    }
    setError('')
    setLoading(true)

    try {
      // Get current position
      let lat = 0, lng = 0
      try {
        await new Promise((res, rej) =>
          navigator.geolocation.getCurrentPosition(
            p => { lat = p.coords.latitude; lng = p.coords.longitude; res() },
            rej,
            { timeout: 5000 }
          )
        )
      } catch (_) {}

      const fd = new FormData()
      fd.append('title', form.title.trim())
      fd.append('description', form.description.trim())
      fd.append('severity', form.severity)
      fd.append('lat', lat)
      fd.append('lng', lng)
      if (photo) {
        let fileToUpload = photo
        if (photo.size > 1024 * 1024) {
          try {
            fileToUpload = await imageCompression(photo, {
              maxSizeMB: 1,
              maxWidthOrHeight: 1920,
              useWebWorker: true,
            })
          } catch (_) { /* fall back to original if compression fails */ }
        }
        fd.append('photo', fileToUpload)
      }

      const license = localStorage.getItem('guard_license') || ''
      const res = await fetch(`${apiConfig.apiUrl}/api/guard/incidents`, {
        method: 'POST',
        headers: { 'X-Guard-License': license },
        body: fd,
      })

      if (!res.ok) throw new Error('Server error')
      setSuccess(true)
      setTimeout(() => { setSuccess(false); onBack() }, 2000)
    } catch (err) {
      setError('Failed to submit. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="card result-card">
        <span className="icon-tile icon-tile-lg tone-success"><Icon name="check" size={28} /></span>
        <h2>Incident reported</h2>
        <p>The control room has your report. Returning to the dashboard…</p>
      </div>
    )
  }

  const titleLen = form.title.length

  return (
    <form onSubmit={submit} className="form-layout">
      <section className="card">
        <div className="field">
          <label id="severity-label">How serious is it?</label>
          <div className="seg-grid" role="radiogroup" aria-labelledby="severity-label">
            {SEVERITIES.map(s => (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={form.severity === s.value}
                onClick={() => setForm(f => ({ ...f, severity: s.value }))}
                className={`seg tone-${s.tone} ${form.severity === s.value ? 'selected' : ''}`}
              >
                <span className="seg-top"><span className="dot" />{s.label}</span>
                <span className="seg-hint">{s.hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label htmlFor="title">Title <span className="req">*</span></label>
          <input
            id="title"
            type="text"
            placeholder="e.g. Unknown vehicle at Gate 2"
            value={form.title}
            onChange={e => { setForm(f => ({ ...f, title: e.target.value })); setError('') }}
            maxLength={120}
          />
          <p className="field-hint">{titleLen}/120</p>
        </div>

        <div className="field">
          <label htmlFor="desc">Details</label>
          <textarea
            id="desc"
            rows={4}
            placeholder="What happened, who was involved, and what action you took…"
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          />
        </div>

        <div className="field">
          <label>Photo <span className="optional">(optional)</span></label>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handlePhoto}
            style={{ display: 'none' }}
          />
          {photoPreview ? (
            <div className="photo-preview">
              <img src={photoPreview} alt="Selected attachment" />
              <button type="button" className="photo-remove" onClick={clearPhoto} aria-label="Remove photo">
                <Icon name="x" size={16} />
              </button>
            </div>
          ) : (
            <button type="button" className="dropzone" onClick={() => fileRef.current?.click()}>
              <span className="icon-tile tone-accent"><Icon name="camera" size={22} /></span>
              <span className="dropzone-title">Take or choose a photo</span>
              <span className="dropzone-sub">Large photos are compressed automatically</span>
            </button>
          )}
        </div>

        {error && <p className="form-error" role="alert"><Icon name="alert" size={16} />{error}</p>}

        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onBack} disabled={loading}>Cancel</button>
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? <span className="spinner spinner-light" /> : <><Icon name="arrowRight" size={18} />{isDemo ? 'Submit demo report' : 'Submit report'}</>}
          </button>
        </div>
      </section>

      <aside className="card form-aside">
        <h2 className="card-title">Before you submit</h2>
        <ul className="tips">
          <li><Icon name="pin" size={16} />Your current GPS location is attached automatically.</li>
          <li><Icon name="camera" size={16} />A clear photo helps the control room respond faster.</li>
          <li><Icon name="siren" size={16} />If anyone is in danger, use the SOS button first.</li>
        </ul>
      </aside>
    </form>
  )
}
