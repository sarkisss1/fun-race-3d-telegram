# Fun Race 3D — Telegram Mini App

A mobile-first 3D obstacle-racing game prototype built with Three.js and Vite. It is designed for browser play and Telegram Mini Apps.

## Implemented

- Three-lane 3D race track, camera, lighting, scenery and five world color themes.
- Player controls: hold to run, release to stop, swipe left/right to change lanes, swipe up to jump and down to duck. Keyboard controls are also supported.
- Six obstacle families: swinging beam, crusher, sliding wall, hurdle, duck barrier and spinner.
- Procedural level layouts with a planned reachable safe lane, increasing difficulty and obstacle combinations.
- Two AI rivals with lane planning, jumping, ducking, obstacle collisions, stun/recovery and finish logic.
- Runner rigs with articulated arms, forearms, legs and shins; run, jump, duck, fall and victory poses.
- Warning rings, collision particles, camera shake and finish celebration.
- Level selection, unlock progression, coins, wins and best progress saved in browser local storage.
- Sound effects with an in-game mute toggle, plus pause/resume controls.
- Telegram WebApp initialization, viewport expansion, theme colors and haptic feedback hooks.
- GitHub Actions build check (`npm run build`).

## Run locally

Requires Node.js 20 or newer.

    npm install
    npm run dev

Open the local Vite URL shown in the terminal.

## Production build

    npm ci
    npm run build
    npm run preview

Vite writes the production site to `dist/`. Deploy the contents of that folder to an HTTPS static host. Then configure the deployed HTTPS URL as the Telegram Mini App URL for your bot using BotFather.

## Release checklist

- [ ] GitHub Actions build succeeds on the final commit.
- [ ] Open the deployed HTTPS URL in a mobile browser.
- [ ] Test hold-to-run, lane swipes, jump and duck on a touchscreen.
- [ ] Test pause/resume, sound toggle and returning to the menu.
- [ ] Play through collisions, falling, finishing and retrying.
- [ ] Verify level unlocks and saved progress after reloading.
- [ ] Open the same URL from Telegram on Android and check viewport, safe areas and haptics.

## Current limitations

- The project has been build-checked in GitHub Actions, but a successful build is not the same as a full Android/Telegram runtime test. Complete the release checklist on a real device before announcing it as released.
- The 3D runners and obstacles are custom procedural Three.js geometry. This is not a port of proprietary Fun Race 3D source code or assets.
- Progress is stored in the browser's local storage; it is not synchronized between devices or Telegram accounts.
- Sound effects are synthesized in the browser and require sound to be enabled.

## License and assets

Use only original or properly licensed assets if adding external models, textures, fonts or audio.
