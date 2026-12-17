import React, { useState } from 'react'
import apiConfig from '../apiConfig'
import Icon from '../components/Icon.jsx'
import { ThemeToggle } from '../components/Shell.jsx'

export default function TokenEntry({ onToken, theme, toggleTheme }) {
  const [input, setInput] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const t = input.trim()
    if (!t) { setErr('Please enter your license number.'); return }

    setLoading(true)
    setErr('')
    try {
      const res = await fetch(`${apiConfig.apiUrl}/api/guard/validate-license?license=${encodeURIComponent(t)}`)
      const data = await res.json()
      if (!res.ok) {
        setErr(data.error || 'Invalid license number.')
        setLoading(false)
        return
      }
      onToken(t)
    } catch (_) {
      setErr('Unable to reach server. Please try again.')
    }
    setLoading(false)
  }

  return (
    <div className="auth-page">
      <header className="auth-top">
        <img src="/logo.png" alt="Garud Kavach" className="topbar-logo" />
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
      </header>

      <main className="auth-main">
        <div className="card auth-card">
          <img src="/logo.png" alt="" className="auth-logo" />
          <h1 className="auth-title">Welcome, Guard</h1>
          <p className="auth-sub">Sign in with your license number to start your shift.</p>

          <form onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="license">License number</label>
              <div className="input-icon">
                <Icon name="key" size={18} />
                <input
                  id="license"
                  type="text"
                  placeholder="e.g. GK-2024-001"
                  value={input}
                  onChange={e => { setInput(e.target.value); setErr('') }}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  aria-invalid={Boolean(err)}
                />
              </div>
              {err && <p className="form-error" role="alert"><Icon name="alert" size={15} />{err}</p>}
            </div>
            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
              {loading ? <><span className="spinner spinner-light" />Verifying…</> : <><Icon name="login" size={18} />Connect</>}
            </button>
          </form>

          <div className="divider"><span>or</span></div>

          <a className="btn btn-outline btn-block" href="/demo">
            Try the demo<Icon name="arrowRight" size={16} />
          </a>
          <p className="auth-foot">Explore a sample shift without a license.</p>
        </div>
      </main>
    </div>
  )
}
