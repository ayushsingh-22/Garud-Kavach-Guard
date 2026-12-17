import React, { useContext } from 'react'
import { WSContext, connectionInfo } from '../context'
import { isDemo } from '../apiConfig'
import Icon from './Icon.jsx'
import SosButton, { SosBanner } from './SosButton.jsx'

export const NAV = [
  { id: 'dashboard', label: 'Home',    icon: 'home',     title: 'Field Dashboard', desc: 'Your shift, location and emergency controls.' },
  { id: 'incident',  label: 'Report',  icon: 'alert',    title: 'Report Incident', desc: 'Log what happened so the control room can act.' },
  { id: 'shifts',    label: 'Shifts',  icon: 'calendar', title: 'My Shifts',       desc: 'Your assignments and logged hours.' },
  { id: 'profile',   label: 'Profile', icon: 'user',     title: 'My Profile',      desc: 'Your personal details, license and pay.' },
]

export function ThemeToggle({ theme, onToggle }) {
  return (
    <button type="button" className="icon-btn" onClick={onToggle}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
    </button>
  )
}

function DutyPill({ clockedIn }) {
  return (
    <span className={`pill ${clockedIn ? 'tone-success' : 'tone-muted'}`}>
      <span className="dot" />{clockedIn ? 'On duty' : 'Off duty'}
    </span>
  )
}

export default function Shell({ screen, setScreen, theme, toggleTheme, onLogout, children }) {
  const { wsState, clockedIn } = useContext(WSContext)
  const conn = connectionInfo(wsState, isDemo)
  const page = NAV.find(n => n.id === screen) || NAV[0]

  return (
    <div className="shell">
      {/* ── Desktop sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img src="/logo.png" alt="Garud Kavach" className="brand-logo" />
          <div>
            <p className="brand-title">Guard Panel</p>
            <p className="brand-sub">Field access</p>
          </div>
        </div>

        <nav className="side-nav" aria-label="Main">
          {NAV.map(item => (
            <button key={item.id} type="button"
              className={`side-link ${screen === item.id ? 'active' : ''}`}
              aria-current={screen === item.id ? 'page' : undefined}
              onClick={() => setScreen(item.id)}>
              <Icon name={item.icon} size={20} />
              <span>{item.label === 'Home' ? 'Dashboard' : item.title}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="side-status">
            <span className={`pill tone-${conn.tone}`}><span className="dot" />{conn.label}</span>
            <DutyPill clockedIn={clockedIn} />
          </div>
          <SosButton compact />
          <div className="side-actions">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <button type="button" className="btn btn-ghost btn-sm" onClick={onLogout} style={{ flex: 1 }}>
              <Icon name="logout" size={16} />{isDemo ? 'Exit demo' : 'Logout'}
            </button>
          </div>
        </div>
      </aside>

      <div className="main">
        {isDemo && (
          <aside className="demo-bar">
            <Icon name="zap" size={16} />
            <strong>Interactive demo</strong>
            <span className="demo-note">Sample GPS only. Reports and SOS stay in this tab.</span>
            <span className="demo-links"><a href="/demo">Reset</a><a href="/">Exit</a></span>
          </aside>
        )}

        {/* ── Mobile top bar ── */}
        <header className="topbar">
          <img src="/logo.png" alt="Garud Kavach" className="topbar-logo" />
          <div className="topbar-text">
            <p className="topbar-title">Garud Kavach</p>
            <p className={`topbar-sub tone-${conn.tone}`}><span className="dot" />{conn.label}</p>
          </div>
          <div className="topbar-actions">
            {screen !== 'dashboard' ? <SosButton compact /> : <DutyPill clockedIn={clockedIn} />}
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </header>

        <main className="content">
          <SosBanner />
          <div className="page-head">
            <h1>{page.title}</h1>
            <p>{page.desc}</p>
          </div>
          {children}
        </main>
      </div>

      {/* ── Mobile bottom nav ── */}
      <nav className="bottom-nav" aria-label="Main">
        {NAV.map(item => (
          <button key={item.id} type="button"
            className={`bnav-item ${screen === item.id ? 'active' : ''}`}
            aria-current={screen === item.id ? 'page' : undefined}
            onClick={() => setScreen(item.id)}>
            <span className="bnav-icon"><Icon name={item.icon} size={22} strokeWidth={1.9} /></span>
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
