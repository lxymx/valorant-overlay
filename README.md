# Overlay Hub — VAL Overlay Studio

VAL Overlay Studio is a React and Node.js app for running VALORANT broadcast overlays.

It includes a 4-item sidebar (Workspace, Teams, Leagues, Test), a VCT-style Agent Select overlay, and a live operator control panel.

## Project layout

```
.
├── client/              # React + Vite frontend
│   ├── public/          # Served assets: fonts, portraits, agents, maps, roles
│   └── src/             # Pages, styles, hooks, and portrait mapping
├── server/              # Express settings API (port 4000)
├── deploy.json          # Sites deploy config (entrypoint: worker.js)
└── worker.js            # Static SPA worker
```

All images, portraits, fonts, maps, roles, and logos live in `client/public/`. Files that Vite imports directly, if any, go in `client/src/assets/`. The app runs on local assets and needs no external image CDN.

## Requirements

- Node.js 18 or newer
- npm 9 or newer
- A modern browser

## Install

Clone the repository and install dependencies for both the client and the server:

```bash
git clone https://github.com/lxymx/valorant-overlay.git
cd valorant-overlay
npm install --prefix client
npm install --prefix server
```

Or from the project root with the helper script:

```bash
npm run install:all
```

## Run in development

Start the backend in one terminal:

```bash
npm run dev:server
```

Start the frontend in a second terminal:

```bash
npm run dev:client
```

Open the app:

- Studio home: `http://localhost:5173/workspace`
- Agent Select control panel: `http://localhost:5173/control/agent-select`
- Agent Select overlay: `http://localhost:5173/overlay/agent-select`

The Vite dev server proxies `/api` to `http://localhost:4000`.

## Build for production

```bash
npm run build
```

The static files are written to `client/dist/`.

To run the settings server in production:

```bash
npm install --prefix server --omit=dev
npm run dev:server
```

## OBS Browser Source

Use the overlay URL in OBS as a Browser Source:

- Size: `1920 × 1080`
- Background: transparent (the overlay page is already transparent)
- Local URL during development: `http://localhost:5173/overlay/agent-select`
- Control panel: `http://localhost:5173/control/agent-select`

State is saved in `localStorage` and synced live through `BroadcastChannel` and storage events, so the control panel updates the overlay without a refresh.

## Controls and shortcuts

- Toggle **Animation ON/OFF** to show or hide the overlay with its intro/outro animation.
- Use **Swap Sides** to swap `DEF` and `ATK` teams. Curtain, timer, and border colors follow each team's side.
- Use **Sponsors** to upload multiple sponsor images. They show in the bottom slot of the center map card and can be removed one by one, reordered, or cleared. If none are uploaded or **Show Sponsors** is OFF, the default center logo shows.
- In **Sponsors**, set **Hold Duration (seconds)** for the time each image stays visible, and use **Show Sponsors** and **Animation** toggles. With 2 or more images, sponsors loop with hold, an 800ms ease-out fade out, a 150ms blank gap, then a 600ms ease-in-out fade in. With 1 image, the logo stays steady.
- Use **Player Name Color** under Appearance & Settings to set the player name color with a picker or hex input.
- Use **Copy OBS Link** to copy the overlay URL.
- **Reset Draft** clears player picks and locks.
- **Reset** restores the timer.

## Deploy

The project includes `deploy.json` and `worker.js` for static SPA hosting with an `ASSETS` binding. Deploy `client/dist` as the static assets directory.
