# DHORA KHA!

A browser-based 3D endless-runner set in a Bangladeshi school, built with Vite, TypeScript and Three.js.

## Play locally
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
npm run preview
```

## Controls
- Desktop: A / Left and D / Right to change lanes; Space / Up to jump; S / Down to slide; F to throw a paper ball.
- Mobile: on-screen left, jump, slide, throw and right controls.
- Escape pauses the run. Switching browser tabs pauses automatically.

## Gameplay
- Three-lane school escape runner with a chase meter.
- Procedural student character and Snake Man pursuer.
- Classroom wings, schoolyard trees and repeating school scenery.
- Desks, book stacks and overhead bars; jump or slide to avoid them.
- Throw paper balls to push Snake Man back.
- Distance score, saved best run, restart and catch sequence.
- No login and no audio.

## Deploy
The GitHub Actions workflow builds the Vite app on pushes to `main`. It can deploy to Cloudflare Pages when the repository has `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets configured. Build output: `dist`.

## Art status
The current characters are procedural 3D approximations. Replace them with final rigged character models and animation assets to match the supplied character design precisely.
