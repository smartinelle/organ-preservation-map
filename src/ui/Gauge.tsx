import { useEffect, useRef, type MutableRefObject } from "react";
import type { Descent } from "../scene/OrganScene";

const REGIMES = [
  { t: "+37°", y: 4 },
  { t: "+4°", y: 22 },
  { t: "−5°", y: 40 },
  { t: "−20°", y: 58 },
  { t: "−135°", y: 78 },
  { t: "−196°", y: 96 },
];
const LAST = REGIMES.length - 1;

function markerY(pos: number) {
  const c = Math.max(0, Math.min(LAST, pos));
  const lo = Math.floor(c);
  const hi = Math.min(LAST, lo + 1);
  const frac = c - lo;
  return REGIMES[lo].y + (REGIMES[hi].y - REGIMES[lo].y) * frac;
}

export function Gauge({
  descentRef,
  active,
}: {
  descentRef: MutableRefObject<Descent>;
  active: number;
}) {
  const marker = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (marker.current) marker.current.style.top = `${markerY(descentRef.current.smooth)}%`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [descentRef]);

  return (
    <div className="gauge">
      <div className="gauge-rail">
        {REGIMES.map((r, i) => (
          <div key={r.t}>
            <div className="gauge-tick" style={{ top: `${r.y}%` }} />
            <div
              className={`gauge-label${i === active ? " active" : ""}`}
              style={{ top: `${r.y}%` }}
            >
              {r.t}
            </div>
          </div>
        ))}
        <div className="gauge-marker" ref={marker} />
      </div>
    </div>
  );
}
