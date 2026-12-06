# Original Fun Race 3D source audit

Reference project: https://github.com/onurozler/FunRace3D-Clone

## What the public source search shows
- The reference is a Unity project (the repository contains Unity ProjectSettings and an Assets/Scenes/MainScene.unity scene reference).
- Its game code is organized into a Game/LevelSystem with a LevelGenerator, AssetManager, and LevelPoolManager.
- The level generator chooses obstacle types and increases obstacle speed as obstacle count rises.
- AssetManager loads obstacle and platform prefabs from Resources folders.
- CharacterPhysicsController reacts to obstacle collisions and activates ragdoll behavior.
- Level difficulty is represented by EASY, MEDIUM, and HARD values associated with increasing obstacle counts.

## Porting decision
The Unity project is not directly executable as a Telegram web page. The Mini App uses a browser runtime (Three.js/WebGL), so mechanics must be recreated in the web game and visual assets must be independently licensed or replaced with original assets. Do not copy proprietary art, audio, or other assets unless their license permits it.

## Porting milestones
1. Recreate the hold-to-run / release-to-stop control loop and lane steering.
2. Build reusable obstacle types and a level generator.
3. Add collision response, fall/recovery states, and finish detection.
4. Add difficulty progression and level configuration.
5. Replace primitive placeholder characters with licensed/custom rigged 3D characters and animations.
6. Test mobile frame rate and Telegram WebView behavior.

## Current web prototype
The first prototype lives in `src/main.js`. Touch controls now use press-and-hold to advance and horizontal finger movement to select a lane. This is an early mechanics prototype, not a complete or exact clone.
