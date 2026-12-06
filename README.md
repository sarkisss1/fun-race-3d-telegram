# Fun Race 3D — Telegram Mini App

A mobile-first 3D obstacle-race prototype built with Three.js and Vite, designed to run inside Telegram Mini Apps.

## Current prototype
- Responsive 3D scene with colorful runner characters, rival runners, track, and animated obstacles
- Touch/pointer lane steering
- Start, retry, finish and collision feedback
- Telegram Mini App SDK initialization and haptic feedback hooks

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

The production build is generated in `dist/`. Deploy that folder to an HTTPS static host, then set the deployed URL as the Telegram Mini App URL with BotFather.

## Important
This is an original playable prototype, not a port of proprietary Fun Race 3D source code or assets. Next steps: refine runner animation and collision logic, add level progression, optimize for mobile devices, and replace placeholder geometry with properly licensed or custom 3D assets.
