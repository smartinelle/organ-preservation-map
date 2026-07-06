import { useEffect, useRef, useState } from "react";
import { OrganScene, type Descent, type Override } from "./scene/OrganScene";
import { Gauge } from "./ui/Gauge";
import { REGIMES, type Regime, type Tone } from "./regimes";

function Term({ children, title }: { children: string; title: string }) {
  return (
    <span className="term" title={title}>
      {children}
    </span>
  );
}

function Brackets() {
  return (
    <span className="brackets" aria-hidden>
      <span className="bk tl" />
      <span className="bk tr" />
      <span className="bk bl" />
      <span className="bk br" />
    </span>
  );
}

function Meter({ active }: { active: number }) {
  return (
    <div className="meter" aria-hidden>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={`mseg${i === active ? " on" : ""}${i < active ? " past" : ""}`}
        />
      ))}
    </div>
  );
}

function Bar({ pct, tone }: { pct: number; tone: Tone }) {
  return (
    <div className={`bar ${tone}`} aria-hidden>
      <i style={{ width: `${pct}%` }} />
    </div>
  );
}

function IconCaution() {
  return (
    <svg viewBox="0 0 16 16" className="ic-svg" aria-hidden>
      <path
        d="M8 2.2 L14.4 13.4 H1.6 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <line x1="8" y1="6.3" x2="8" y2="9.7" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="8" cy="11.4" r="0.75" fill="currentColor" />
    </svg>
  );
}

function IconConfirm() {
  return (
    <svg viewBox="0 0 16 16" className="ic-svg" aria-hidden>
      <path
        d="M2.7 8.4 L6.3 12 L13.3 4.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Readout({ k, v, note }: { k: string; v: string; note?: string }) {
  return (
    <div className="ro">
      <span className="ro-k">{k}</span>
      <span className="ro-dots" aria-hidden />
      <span className="ro-v">
        {v}
        {note && <em>{note}</em>}
      </span>
    </div>
  );
}

type RewarmPhase = "idle" | "warming" | "failed";

const LAST = REGIMES.length - 1;

export function App() {
  // continuous descent value, eased in a single rAF loop (decoupled from React)
  const descent = useRef<Descent>({ target: 0, smooth: 0 });
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [rewarm, setRewarm] = useState<RewarmPhase>("idle");

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      descent.current.target = Math.min(1, Math.max(0, p)) * LAST;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    let raf = 0;
    const tick = () => {
      const d = descent.current;
      d.smooth += (d.target - d.smooth) * 0.14; // inertia → weighted, smooth feel
      if (Math.abs(d.target - d.smooth) < 0.0004) d.smooth = d.target;
      const ni = Math.max(0, Math.min(LAST, Math.round(d.smooth)));
      if (ni !== activeRef.current) {
        activeRef.current = ni;
        setActive(ni); // React updates only when a regime boundary is crossed
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const R: Regime = REGIMES[active];
  const nn = String(R.idx + 1).padStart(2, "0");
  const onFloor = active === LAST;

  // leaving the floor cancels any rewarm attempt
  useEffect(() => {
    if (!onFloor && rewarm !== "idle") setRewarm("idle");
  }, [onFloor, rewarm]);

  // The Rewarm payoff: descending was free, ascending will not complete.
  let override: Override = null;
  let capIce = R.ice;
  if (onFloor) {
    if (rewarm === "warming") override = { ice: 0.46, crack: 0.5 };
    else if (rewarm === "failed") override = { ice: 0.72, crack: 1.0 };
  }
  if (override) capIce = override.ice;

  const startRewarm = () => {
    setRewarm("warming");
    window.setTimeout(() => setRewarm("failed"), 2600);
  };

  return (
    <>
      <div className="stage">
        <OrganScene descentRef={descent} override={override} />
        <Gauge descentRef={descent} active={active} />

        <div className="console">
          <Brackets />

          {/* ---- top system bar ---- */}
          <header className="con-top">
            <div className="sys">
              <span className="led" />
              <span className="sys-name">ORGAN PRESERVATION</span>
              <span className="sys-sub">/ THERMAL REGIMES</span>
            </div>
            <div className="readout">
              <span className="k">Depth</span>
              <span className="v">
                {nn} / 06 · {R.temp} {R.unit}
              </span>
            </div>
          </header>

          {/* ---- main: specimen chamber + data console ---- */}
          <div className="con-main">
            <section className="specimen">
              <Brackets />
              <span className="frame-tab">Specimen — Human kidney · procedural</span>
              <span className="frame-cap">
                State · {R.stateShort} — uICE {capIce.toFixed(2)}
              </span>
            </section>

            <section className="data" key={active}>
              <span className="eyebrow">The Cold Descent · {nn} / 06</span>

              {/* ---- hero indicators: the trade-off, made big ---- */}
              <section className="hero">
                <div className="hero-grid">
                  <div className="hstat">
                    <span className="hstat-k">Temperature</span>
                    <span className="hstat-v">
                      {R.temp}
                      <span className="unit">{R.unit}</span>
                    </span>
                    <span className="hstat-sub">{R.family}</span>
                    <Meter active={R.idx} />
                  </div>
                  <div className="hstat">
                    <span className="hstat-k">Time bought</span>
                    <span className="hstat-v">
                      {R.time.v}
                      {R.time.unit && <span className="unit">{R.time.unit}</span>}
                    </span>
                    <span className="hstat-sub">{R.time.sub}</span>
                    <Bar pct={R.time.pct} tone="good" />
                  </div>
                </div>

                {onFloor ? (
                  <div className="hero-rev">
                    <div className="rev-top">
                      <span className="hstat-k">Recovery after rewarm</span>
                      {rewarm === "idle" && (
                        <button className="rewarm-btn" onClick={startRewarm}>
                          Initiate rewarm ▸
                        </button>
                      )}
                      {rewarm === "warming" && (
                        <span className="rev-v warn">Rewarming… holding integrity</span>
                      )}
                      {rewarm === "failed" && (
                        <span className="rev-v bad">
                          Function not recovered · ice returned
                          <button className="rewarm-reset" onClick={() => setRewarm("idle")}>
                            reset
                          </button>
                        </span>
                      )}
                    </div>
                    <Bar
                      pct={rewarm === "warming" ? 14 : rewarm === "failed" ? 4 : R.recovery.pct}
                      tone="bad"
                    />
                  </div>
                ) : (
                  <div className="hero-rev">
                    <div className="rev-top">
                      <span className="hstat-k">Recovery after rewarm</span>
                      <span className={`rev-v ${R.recovery.tone}`}>{R.recovery.label}</span>
                    </div>
                    <Bar pct={R.recovery.pct} tone={R.recovery.tone} />
                  </div>
                )}
              </section>

              <section className="module">
                <h4>Readout</h4>
                <div className="module-body">
                  {R.readout.map((row) => (
                    <Readout key={row.k} k={row.k} v={row.v} note={row.note} />
                  ))}
                </div>
              </section>

              <div className="module-row">
                <section className="module">
                  <h4>Possible complications</h4>
                  <div className="module-body">
                    <ul className="list bad">
                      {R.complications.map((c, i) => (
                        <li key={i}>
                          <span className="ic">
                            <IconCaution />
                          </span>
                          <span>
                            {c.term ? (
                              <>
                                <Term title={c.term.def}>{c.term.word}</Term>
                                {c.text}
                              </>
                            ) : (
                              c.text
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>

                <section className="module">
                  <h4>Where it shines</h4>
                  <div className="module-body">
                    <ul className="list good">
                      {R.shines.map((s, i) => (
                        <li key={i}>
                          <span className="ic">
                            <IconConfirm />
                          </span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              </div>

              <section className="module">
                <h4>Who's building it</h4>
                <div className="module-body">
                  <ul className="orgs">
                    {R.orgs.map((o) => (
                      <li key={o.name + o.href}>
                        <a href={o.href} target="_blank" rel="noreferrer">
                          <span className="org-name">{o.name}</span>
                          <span className="org-sub">{o.sub}</span>
                          <span className="arr">↗</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            </section>
          </div>

          {/* ---- bottom status strip ---- */}
          <footer className="con-bottom">
            <span className="regime-name">
              Regime {nn} / 06 — {R.name}
            </span>
            <div className="progress" aria-hidden>
              {REGIMES.map((_, i) => (
                <span
                  key={i}
                  className={`seg${i === active ? " on" : ""}${i < active ? " past" : ""}`}
                />
              ))}
            </div>
            <span className="scrollhint">
              {onFloor ? "The floor — try rewarming ↑" : "Scroll to descend ↓"}
            </span>
          </footer>
        </div>
      </div>

      {/* tall element that drives the scroll-through-regimes */}
      <div className="scroller" style={{ height: `${REGIMES.length * 100}vh` }} aria-hidden />
    </>
  );
}
