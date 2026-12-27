# Overlay Hub — VAL Overlay Studio

## Requirements

- Node.js 18 or newer
- npm 9 or newer

## Install

```bash
git clone https://github.com/lxymx/valorant-overlay.git
cd valorant-overlay
npm run install:all
```

## Run in development

Start the app from the project root:

```bash
npm run dev
```

Open:

- Control panel: `http://localhost:5173/control/agent-select`
- Overlay: `http://localhost:5173/overlay/agent-select`

## Build for production

```bash
npm run build
```

The static files are written to `client/dist/`.

Click [here](https://youtu.be/gfRTff76E90) for a sample.
