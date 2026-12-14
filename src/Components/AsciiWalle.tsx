import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { RAMP, walleFrames } from "./walleFrames";

const FPS = 12;
// Three-quarter view: the still frame for reduced motion, and where the spin starts.
const START = Math.round(walleFrames.length / 8);

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
  );
}

// Frames store shading as levels 1-9. Dense characters should mean shadow, so
// light backgrounds use the ramp reversed. Outline glyphs pass through untouched.
function decode(frame: string, light: boolean) {
  return frame.replace(/[1-9]/g, (d) => RAMP[light ? RAMP.length - Number(d) : Number(d)]);
}

export function AsciiWalle() {
  const light = !useMediaQuery("(prefers-color-scheme: dark)");
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const frames = useMemo(() => walleFrames.map((f) => decode(f, light)), [light]);
  const [index, setIndex] = useState(START);

  useEffect(() => {
    if (still) {
      setIndex(START);
      return;
    }
    const id = window.setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % frames.length);
    }, 1000 / FPS);
    return () => window.clearInterval(id);
  }, [still, frames.length]);

  return (
    <pre className="walle" role="img" aria-label="A spinning ASCII rendering of WallE, from a CAD model I designed">
      {frames[index]}
    </pre>
  );
}
