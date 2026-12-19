// Render one beat of the comedy on a CI runner.
//
//   xvfb-run -a node scripts/render-beat.mjs --beat 1 --frames 30
//
// - deterministic: Remotion renders frame N from the composition's own clock (useCurrentFrame),
//   no requestAnimationFrame, no wall-clock, so any frame range renders the same pixels anywhere
// - frames are captured as PNG (imageFormat: png) and encoded to h264 by Remotion's own ffmpeg
// - Chrome is the runner's installed one (channel chrome), never a downloaded Chromium
// - GL: Remotion's `angle` renderer (--use-gl=angle, ANGLE over the desktop GL that Xvfb + Mesa
//   expose = llvmpipe). The actual WebGL renderer string is printed so calibration can prove it.
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
};

const beat = Number(arg("beat", "1"));
const frames = Number(arg("frames", "0")); // 0 = the whole composition
const concurrency = Number(arg("concurrency", "1"));
const id = `Beat${String(beat).padStart(2, "0")}`;
const outDir = arg("out-dir", "out");
const chromePath = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const gl = process.env.REMOTION_GL || "angle";

fs.mkdirSync(outDir, { recursive: true });
const outputLocation = path.join(outDir, `beat-${beat}.mp4`);

const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.tsx") });
console.log(`[beat ${beat}] bundled in ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${serveUrl}`);

const chromiumOptions = { gl };
const common = { serveUrl, browserExecutable: chromePath, chromiumOptions };

let composition;
try {
  composition = await selectComposition({ ...common, id, inputProps: {} });
} catch (e) {
  console.log(`[beat ${beat}] composition ${id} does not exist yet — skipping (nothing to render)`);
  process.exit(0);
}

// The WebGL renderer actually in use is logged by the composition itself (one line per render),
// captured below through onBrowserLog: llvmpipe means real GL through Xvfb, SwiftShader means
// Chrome fell back to software ANGLE.
const frameRange = frames > 0 ? [0, Math.min(frames, composition.durationInFrames) - 1] : undefined;
const total = frameRange ? frameRange[1] - frameRange[0] + 1 : composition.durationInFrames;
console.log(`[beat ${beat}] composition ${id}: ${composition.durationInFrames} frames at ${composition.fps} fps, rendering ${total}`);

const t1 = Date.now();
let last = t1, lastFrames = 0;
await renderMedia({
  ...common,
  composition,
  codec: "h264",
  imageFormat: "png",
  outputLocation,
  frameRange,
  concurrency,
  crf: 18,
  onBrowserLog: (log) => {
    const text = String(log.text ?? "");
    if (text.includes("WEBGL_RENDERER=")) console.log(`[beat ${beat}] ${text.trim()}`);
  },
  onProgress: ({ renderedFrames }) => {
    if (renderedFrames - lastFrames >= 10) {
      const now = Date.now();
      const spf = (now - last) / 1000 / (renderedFrames - lastFrames);
      console.log(`[beat ${beat}] ${renderedFrames}/${total} frames, ${spf.toFixed(2)} s/frame`);
      last = now;
      lastFrames = renderedFrames;
    }
  },
});

const secs = (Date.now() - t1) / 1000;
console.log(`[beat ${beat}] rendered ${total} frames in ${secs.toFixed(1)}s = ${(secs / total).toFixed(2)} s/frame (concurrency ${concurrency})`);
console.log(`[beat ${beat}] wrote ${outputLocation} (${(fs.statSync(outputLocation).size / 1e6).toFixed(1)} MB)`);
