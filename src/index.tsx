import React from "react";
import { Composition, registerRoot } from "remotion";
import { DeliveryBeat1, DELIVERY_FRAMES } from "./videos/delivery/Port";

/**
 * One composition per beat of "The Package That Wouldn't Fit".
 * Beat01 is the lobby beat; the rest are added here as they are built. The render
 * script maps beat N to the id `BeatNN` and skips beats that do not exist yet.
 */
const BEATS: { id: string; component: React.FC; frames: number }[] = [
  { id: "Beat01", component: DeliveryBeat1, frames: DELIVERY_FRAMES },
];

export const Root: React.FC = () => (
  <>
    {BEATS.map((b) => (
      <Composition key={b.id} id={b.id} component={b.component} durationInFrames={b.frames} fps={30} width={1080} height={1920} />
    ))}
  </>
);

registerRoot(Root);
