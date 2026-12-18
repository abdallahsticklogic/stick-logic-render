import React from "react";
import {
  AbsoluteFill,
  Composition,
  interpolate,
  registerRoot,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

/**
 * Pipeline test scene. Deliberately simple: gradients, shapes and motion only,
 * so a render failure points at the pipeline and not at the artwork.
 * The frame number is printed on screen so a stitched video can be checked
 * for gaps or duplicated frames at shard boundaries.
 */
const TestScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const hue = interpolate(frame, [0, durationInFrames - 1], [205, 325]);
  const pop = spring({ frame, fps, config: { damping: 12, mass: 0.7 } });
  const orbit = interpolate(frame, [0, durationInFrames], [0, Math.PI * 2]);
  const progress = interpolate(frame, [0, durationInFrames - 1], [0, 100]);

  const bars = [0, 1, 2, 3, 4].map((i) => {
    const h = 120 + 90 * Math.abs(Math.sin((frame / fps) * 2 + i * 0.7));
    return { h, hue: (hue + i * 24) % 360 };
  });

  return (
    <AbsoluteFill style={{ backgroundColor: `hsl(${hue}, 60%, 10%)` }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 42%, hsla(${hue}, 95%, 62%, 0.35), transparent 62%)`,
        }}
      />

      <AbsoluteFill
        style={{
          alignItems: "center",
          paddingTop: 190,
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        <div
          style={{
            color: "rgba(255,255,255,0.75)",
            fontSize: 34,
            letterSpacing: 8,
            fontWeight: 700,
          }}
        >
          STICK LOGIC
        </div>
        <div
          style={{
            color: "rgba(255,255,255,0.4)",
            fontSize: 24,
            letterSpacing: 4,
            marginTop: 14,
          }}
        >
          RENDER PIPELINE TEST
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            width: 560,
            height: 560,
            borderRadius: "50%",
            border: `6px solid hsla(${hue}, 90%, 72%, 0.3)`,
            position: "relative",
            transform: `scale(${0.8 + 0.2 * pop})`,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 280 - 36 + Math.cos(orbit) * 280,
              top: 280 - 36 + Math.sin(orbit) * 280,
              width: 72,
              height: 72,
              borderRadius: "50%",
              background: `hsl(${(hue + 140) % 360}, 90%, 64%)`,
              boxShadow: `0 0 60px hsla(${(hue + 140) % 360}, 95%, 65%, 0.8)`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: "100%",
              height: "100%",
              alignItems: "center",
              justifyContent: "center",
              display: "flex",
              color: "#ffffff",
              fontSize: 132,
              fontWeight: 800,
              letterSpacing: -4,
              fontFamily: "Arial, Helvetica, sans-serif",
            }}
          >
            {String(frame).padStart(3, "0")}
          </div>
        </div>
      </AbsoluteFill>

      <AbsoluteFill
        style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 250 }}
      >
        <div style={{ display: "flex", alignItems: "flex-end", gap: 22, height: 220 }}>
          {bars.map((b, i) => (
            <div
              key={i}
              style={{
                width: 46,
                height: b.h,
                borderRadius: 23,
                background: `hsl(${b.hue}, 85%, 60%)`,
              }}
            />
          ))}
        </div>
      </AbsoluteFill>

      <AbsoluteFill
        style={{ justifyContent: "flex-end", padding: "0 80px 120px 80px" }}
      >
        <div style={{ height: 16, borderRadius: 8, background: "rgba(255,255,255,0.12)" }}>
          <div
            style={{
              width: `${progress}%`,
              height: "100%",
              borderRadius: 8,
              background: `hsl(${(hue + 60) % 360}, 90%, 62%)`,
            }}
          />
        </div>
        <div
          style={{
            marginTop: 24,
            color: "rgba(255,255,255,0.55)",
            fontSize: 26,
            letterSpacing: 2,
            fontFamily: "Arial, Helvetica, sans-serif",
            textAlign: "center",
          }}
        >
          {durationInFrames} frames · {fps} fps · 1080x1920
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Root: React.FC = () => (
  <Composition
    id="TestVideo"
    component={TestScene}
    durationInFrames={300}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(Root);
