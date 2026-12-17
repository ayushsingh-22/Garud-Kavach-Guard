# Garud Kavach - Field Guard PWA

![Guard App](https://img.shields.io/badge/Mobile-PWA-blue)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?logo=vite&logoColor=white)
![WebSocket](https://img.shields.io/badge/WebSocket-Real--Time-green)
![Responsive](https://img.shields.io/badge/Responsive-Mobile%20%7C%20Tablet%20%7C%20Desktop-orange)

## 📋 Overview

The **Garud Kavach Guard App** is a Progressive Web Application (PWA) designed specifically for field security personnel. It acts as the mobile counterpart to the Garud Kavach enterprise platform, allowing guards to clock in/out, report incidents with photos, manage their shift schedules, and send real-time SOS alerts.

Powered by WebSockets, it continuously shares the guard's live location with the Control Room (Super Admin dashboard) when on duty.

The interface shares the design language of the main Garud Kavach web platform (slate neutrals, orange brand accent, card-based layout) and adapts to any screen: a top bar and bottom navigation on phones, and a sidebar layout on desktop.

### 🖼️ App Screens

<table align="center">
  <tr>
    <td align="center"><img src="./PWA/01-login.png" width="100%" alt="License sign-in"/><br/><sub><b>License Sign-in</b></sub></td>
    <td align="center"><img src="./PWA/02-dashboard.png" width="100%" alt="Dashboard, off duty"/><br/><sub><b>Dashboard · Off Duty</b></sub></td>
    <td align="center"><img src="./PWA/03-on-duty.png" width="100%" alt="Dashboard, on duty with shift timer"/><br/><sub><b>On Duty · Shift Timer</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="./PWA/04-sos-confirm.png" width="100%" alt="SOS two-tap confirmation"/><br/><sub><b>SOS · Tap to Confirm</b></sub></td>
    <td align="center"><img src="./PWA/05-sos-active.png" width="100%" alt="SOS active banner"/><br/><sub><b>SOS · Alert Sent</b></sub></td>
    <td align="center"><img src="./PWA/06-report.png" width="100%" alt="Incident report form"/><br/><sub><b>Report Incident</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="./PWA/07-shifts.png" width="100%" alt="Shift schedule"/><br/><sub><b>My Shifts</b></sub></td>
    <td align="center"><img src="./PWA/08-profile.png" width="100%" alt="Guard profile"/><br/><sub><b>My Profile</b></sub></td>
    <td align="center"><img src="./PWA/09-dark-mode.png" width="100%" alt="Dark mode"/><br/><sub><b>Dark Mode</b></sub></td>
  </tr>
</table>

#### 🖥️ Desktop View

<p align="center">
  <img src="./PWA/10-desktop.png" width="100%" alt="Desktop layout with sidebar"/>
</p>

## ✨ Features

### 📡 Real-Time Field Operations

- **Live Location Tracking**: Automatically pings GPS coordinates to the control room every 60 seconds while clocked in.
- **Clock In / Out with Shift Timer**: One large button starts and ends a shift; a live `HH:MM:SS` timer and "since" time show how long the guard has been on duty.
- **Live Status at a Glance**: Cards show the connection state (Connected / Connecting / Offline), whether location sharing is active, and the time of the last GPS fix.
- **Clear GPS Feedback**: If location permission is denied, the app says so instead of showing empty `0.00000` coordinates.

### 🚨 Emergency SOS

- **Two-Tap Safety**: The first tap arms the SOS button for 4 seconds and the second tap sends it, preventing accidental alerts.
- **Reachable Everywhere**: A compact SOS button sits in the top bar (mobile) or sidebar (desktop) on every screen, not just the dashboard.
- **Persistent Alert Banner**: After an SOS is sent, an "SOS active" banner with the time stays visible across all screens until dismissed.

### 📋 Reporting & Schedules

- **Incident Reporting**: Severity options with short guidance (Low, Medium, High, SOS), a title character counter, and built-in photo capture with automatic compression. GPS location is attached automatically.
- **Shift Management**: Summary counts (active, upcoming, completed, hours logged), a "Next shift · starts in N hrs" card, and status-coloured shift cards.
- **Profile & License Info**: Contact details, license number, hourly rate, and a warning when the license is expired or expires within 30 days.

### 🎨 Responsive, Unified Design

- **One App, Every Screen**: The same components reflow from small phones (340px) through tablets to wide desktops.
  - **Phone & tablet**: Sticky top bar with logo and connection status, plus a bottom navigation bar that respects notches and home indicators.
  - **Desktop (≥ 900px)**: A "Guard Panel" sidebar matching the main Garud Kavach dashboards, with status, SOS, theme toggle, and logout.
- **Brand Consistency**: Same Geist typography, slate palette, orange accent, and Garud Kavach logo as the main web platform.
- **Dark / Light Themes**: Follows the device's setting by default, remembers the guard's choice, and applies it before first paint (no flash).
- **Accessible**: Keyboard focus rings, ARIA labels on navigation and controls, pinch-zoom enabled, and reduced-motion support.

### 📱 Progressive Web App (PWA)

- **Installable**: Can be installed directly to the home screen on iOS and Android, bypassing app stores.
- **Offline Resilience**: Service workers cache assets for faster loading in poor network areas.
- **Token-based Auth**: Secure sign-in via unique Guard License keys.

### 🧪 Interactive Demo

- Open **`/demo`** to explore a sample shift without a license or backend: clock in, send a test SOS, file a demo report, and browse sample shifts and profile. Nothing is sent to the control room.

## 🧰 Technology Stack

- **Frontend Framework**: React 19
- **Build Tool**: Vite 6.0
- **PWA Support**: `vite-plugin-pwa`
- **Real-Time Data**: Native WebSockets (`ws://` / `wss://`) connecting directly to the Go backend
- **Image Handling**: `browser-image-compression` for optimized mobile uploads
- **Styling**: Vanilla CSS with design tokens (CSS custom properties) and responsive breakpoints, no UI framework
- **Typography**: Geist Variable (`@fontsource-variable/geist`)

## 📁 Project Structure

```text
src/
├── App.jsx               # Session state: WebSocket, clock in/out, location pings, SOS
├── context.js            # Shared WSContext + connection status helpers
├── apiConfig.js          # API/WebSocket URL resolution and demo-mode flag
├── index.css             # Design tokens, layout, and responsive styles
├── components/
│   ├── Shell.jsx         # Responsive layout: sidebar (desktop) / top bar + bottom nav (mobile)
│   ├── SosButton.jsx     # Two-tap SOS button + global SOS banner
│   └── Icon.jsx          # Inline SVG icon set
└── screens/
    ├── TokenEntry.jsx    # License sign-in
    ├── Dashboard.jsx     # Duty card, SOS, status stats, location, quick actions
    ├── IncidentForm.jsx  # Incident report with severity and photo
    ├── ShiftSchedule.jsx # Shift stats, next shift, shift list
    └── Profile.jsx       # Guard details and license status
```

## 🚀 Installation

```bash
# Clone the repository

git clone https://github.com/ayushsingh-22/Garud-Kavach-Guard.git
cd Garud-Kavach-Guard

# Install dependencies

npm install

# Start the development server (https://localhost:5174)

npm run dev
```

To test the application locally, ensure the main **Garud-Kavach-Server** is running and configured correctly in your `.env` file for API & WebSocket URLs. To try the UI without a backend, open `https://localhost:5174/demo`.

```bash
# Production build

npm run build
npm run preview
```

## 🔌 Integration with Server

The app connects to the main Garud Kavach Go Server:
- **REST API (`/api/guard/*`)**: Validates the license, fetches shifts and profile details, and submits incident reports.
- **WebSocket (`/ws/guard?license=...`)**: Maintains a persistent connection for real-time duty tracking (`clockin`, `location`, `clockout`) and SOS broadcasting (`sos`).

## 🔒 Security

- **License Key Auth**: Guards authenticate using their unique government-issued or company-issued license number.
- **Location Privacy**: Location tracking is strictly enforced *only* when the guard is clocked in ("On Duty").
- **Disconnect Handling**: Connection drops are gracefully handled with automatic WebSocket reconnects; an invalid license returns the guard to the sign-in screen.

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.
