# stick-logic-render

Render pipeline for the Stick Logic 3D comedy ("The Package That Wouldn't Fit").
One GitHub Actions job per beat, then one job that stitches the beats with ffmpeg.

## What is here

- `src/videos/delivery/` — the comedy: `story.ts` (timeline, cameras, box, doors),
  `world.ts` (the lobby scene), `cast.ts` (the characters), `Port.tsx` (the Remotion composition).
- `src/videos/crane/` — the shared drawing/lighting/post library the comedy is built on
  (ink lines, two-tone shading, character cards, lens blur, colour grade).
- `src/index.tsx` — registers one composition per beat: `Beat01`, `Beat02`, … A beat that
  is not built yet has no composition, and the render script skips it instead of failing.
- `scripts/render-beat.mjs` — renders one beat: bundles, prints the WebGL renderer in use,
  renders deterministic frames (Remotion's frame clock, PNG capture) and encodes h264.
- `.github/workflows/render.yml` — 12-job matrix (one beat per job, `timeout-minutes: 60`),
  each job uploads its beat as an artifact; the `concat` job stitches them in order.

## Rendering

Actions → render → Run workflow:

- `mode: calibrate` renders beat 1 only, `frames` frames, and prints seconds/frame plus the
  WebGL renderer (it must say `llvmpipe`; `SwiftShader` means Chrome fell back to software).
- `mode: full` renders every beat that exists, whole composition.

GL: Chrome is the runner's own `/usr/bin/google-chrome` (no Chromium download) and runs under
`xvfb-run`, so ANGLE gets a real X display and uses Mesa's llvmpipe. Remotion's `angle` renderer
maps to `--use-gl=angle`; Remotion does not expose arbitrary Chrome flags, so
`--use-angle=gl` is reached through ANGLE's default GL backend rather than passed literally.

## Locally

```bash
npm ci
npx remotion studio src/index.tsx
node scripts/render-beat.mjs --beat 1 --frames 30
```
