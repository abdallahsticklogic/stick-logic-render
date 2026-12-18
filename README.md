# stick-logic-render

Test bed for the render pipeline: a Remotion 4 project plus a GitHub Actions
workflow that renders one composition by splitting its frames across parallel
shards, then stitches the shards into a single MP4.

## What is here

- `src/index.tsx` — one composition, `TestVideo`: 1080x1920, 30 fps, 300 frames
  (10 seconds). Gradients, shapes and motion only; the frame number is printed on
  screen so a stitched video can be checked for gaps at shard boundaries.
- `.github/workflows/render.yml` — `workflow_dispatch` workflow:
  1. `plan` splits the frame range into N shards.
  2. `render` runs one job per shard in parallel, each calling
     `remotion render ... --frames=<start>-<end>`, and uploads its clip.
  3. `concat` downloads every shard clip, stitches them in order with ffmpeg,
     checks the frame count, and uploads `final.mp4` as the `final-video`
     artifact.

## Running it

Actions → render → Run workflow. Inputs: composition ID, shard count, total frames.

Locally:

```bash
npm install
npx remotion render src/index.tsx TestVideo out/video.mp4
```
