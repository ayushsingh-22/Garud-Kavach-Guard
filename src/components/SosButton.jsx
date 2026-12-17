import React, { useContext, useEffect, useRef, useState } from 'react'
import { WSContext } from '../context'
import { isDemo } from '../apiConfig'
import Icon from './Icon.jsx'

// Two-tap SOS: first tap arms it for 4s, second tap sends.
// `compact` renders the small pill used in the top bar / sidebar.
export default function SosButton({ compact = false }) {
  const { wsState, sendSOS, sosSent } = useContext(WSContext)
  const [armed, setArmed] = useState(false)
  const [sending, setSending] = useState(false)
  const timer = useRef()

  useEffect(() => () => clearTimeout(timer.current), [])

  const disabled = sending || (!isDemo && wsState !== 'open')

  const onClick = async () => {
    clearTimeout(timer.current)
    if (!armed) {
      setArmed(true)
      timer.current = setTimeout(() => setArmed(false), 4000)
      return
    }
    setArmed(false)
    setSending(true)
    try { await sendSOS() } finally { setSending(false) }
  }

  if (compact) {
    return (
      <button
        type="button"
        className={`sos-compact ${armed ? 'armed' : ''}`}
        onClick={onClick}
        disabled={disabled}
        aria-label={armed ? 'Tap again to send SOS' : 'SOS'}
      >
        <Icon name="siren" size={16} strokeWidth={2.2} />
        <span>{sending ? 'Sending' : armed ? 'Confirm' : 'SOS'}</span>
      </button>
    )
  }

  let label
  if (sending) label = 'Sending SOS…'
  else if (armed) label = isDemo ? 'Tap again to run the test' : 'Tap again to confirm SOS'
  else if (sosSent) label = isDemo ? 'Run test again' : 'SOS sent · Tap to resend'
  else label = isDemo ? 'Test SOS alert' : 'Send SOS alert'

  return (
    <>
      <button
        type="button"
        className={`sos-btn ${armed ? 'armed' : ''} ${!armed && !sosSent && !disabled ? 'pulse' : ''}`}
        onClick={onClick}
        disabled={disabled}
      >
        {sending ? <span className="spinner spinner-light" /> : <Icon name="siren" size={22} strokeWidth={2.2} />}
        {label}
      </button>
      <p className={`sos-hint ${armed ? 'armed' : ''}`}>
        {armed
          ? (isDemo ? 'This test will not contact the control room.' : 'Your live location will be sent to the control room.')
          : disabled && !sending
          ? 'SOS is available once you are connected.'
          : 'Tap twice to send. Use only in an emergency.'}
      </p>
    </>
  )
}

export function SosBanner() {
  const { sosSent, sosTime, clearSosSent } = useContext(WSContext)
  if (!sosSent) return null
  return (
    <div className="sos-banner" role="alert">
      <span className="sos-banner-icon"><Icon name="siren" size={20} /></span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <strong>{isDemo ? 'SOS simulated' : 'SOS active'}</strong>
        <p>{isDemo ? 'Simulation completed' : 'Control room alerted'}{sosTime ? ` at ${sosTime}` : ''}</p>
      </div>
      <button type="button" className="sos-banner-close" onClick={clearSosSent}>Dismiss</button>
    </div>
  )
}
