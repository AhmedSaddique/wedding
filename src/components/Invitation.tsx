"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { wedding, type WeddingEvent } from "@/config/wedding";
import "./invitation.css";

/** Distance between two cards along the tunnel, in px. Gates sit halfway. */
const GAP = 1500;

function parseDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Small repeatable random, so decorations sit in the same place every render. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function Divider() {
  return (
    <div className="divider" aria-hidden="true">
      <span />
      <svg viewBox="0 0 24 24">
        <path d="M12 2 L15 9 L22 12 L15 15 L12 22 L9 15 L2 12 L9 9 Z" />
      </svg>
      <span />
    </div>
  );
}

/** Falling petals, each with its own position, size and timing. */
function Petals({ count, seed }: { count: number; seed: number }) {
  const rand = seeded(seed + 11);
  const petals = Array.from({ length: count }, (_, i) => ({
    id: i,
    left: rand() * 100,
    size: 7 + rand() * 9,
    delay: -rand() * 9,
    time: 6 + rand() * 6,
    drift: (rand() - 0.5) * 60,
  }));
  return (
    <div className="petals" aria-hidden="true">
      {petals.map((petal) => (
        <span
          key={petal.id}
          style={
            {
              left: `${petal.left.toFixed(1)}%`,
              width: `${petal.size.toFixed(1)}px`,
              height: `${(petal.size * 0.7).toFixed(1)}px`,
              animationDelay: `${petal.delay.toFixed(2)}s`,
              animationDuration: `${petal.time.toFixed(2)}s`,
              "--drift": `${petal.drift.toFixed(0)}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** Background music. Put your song at public/music/theme.wav; with no file the button hides itself. */
function MusicToggle() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.6;
    // The visitor has just tapped "Open Invitation", so the browser allows this to start.
    audio.play().catch(() => {});
  }, []);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  };

  return (
    <>
      <audio
        ref={audioRef}
        src="/music/theme.wav"
        loop
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setMissing(true)}
      />
      {!missing && (
        <button
          type="button"
          className={`music ${playing ? "is-playing" : ""}`}
          onClick={toggle}
          aria-label={playing ? "Pause music" : "Play music"}
          aria-pressed={playing}
        >
          <i />
          <i />
          <i />
          <i />
        </button>
      )}
    </>
  );
}

/** Life for the opening scene: fireworks in the sky, twinkling lights, a breathing glow and near petals. */
function buildSceneFx() {
    let seed = 71;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const colours = ["#ffd98a", "#ff9db0", "#fff3d6", "#ffb347", "#f7c9ff"];
    const bursts = [
      [16, 25],
      [84, 23],
      [30, 33],
      [70, 32],
      [50, 21],
      [8, 36],
      [92, 35],
    ].map(([x, y], i) => ({
      id: i,
      x,
      y,
      size: 16 + rnd() * 12,
      delay: i * 0.83 + rnd() * 0.6,
      duration: 3.4 + rnd() * 1.6,
      colour: colours[i % colours.length],
    }));
    const lights = Array.from({ length: 34 }, (_, i) => ({
      id: i,
      x: 4 + rnd() * 92,
      y: 34 + rnd() * 44,
      size: 2 + rnd() * 4,
      delay: rnd() * 4,
      duration: 1.4 + rnd() * 2.4,
    }));
    const near = Array.from({ length: 7 }, (_, i) => ({
      id: i,
      x: rnd() * 100,
      size: 16 + rnd() * 16,
      delay: -rnd() * 9,
      duration: 6 + rnd() * 4,
      drift: (rnd() - 0.5) * 160,
    }));
    return { bursts, lights, near };
}

const SCENE_FX = buildSceneFx();

function SceneFx() {
  const fx = SCENE_FX;

  return (
    <div className="scene-fx" aria-hidden="true">
      <div className="scene-glow" />
      {fx.lights.map((l) => (
        <span
          key={l.id}
          className="scene-light"
          style={{
            left: `${l.x.toFixed(1)}%`,
            top: `${l.y.toFixed(1)}%`,
            width: `${l.size.toFixed(1)}px`,
            height: `${l.size.toFixed(1)}px`,
            animationDelay: `${l.delay.toFixed(2)}s`,
            animationDuration: `${l.duration.toFixed(2)}s`,
          }}
        />
      ))}
      {fx.bursts.map((b) => (
        <span
          key={b.id}
          className="firework"
          style={
            {
              left: `${b.x}%`,
              top: `${b.y}%`,
              color: b.colour,
              "--r": `${b.size.toFixed(1)}vh`,
              "--delay": `${b.delay.toFixed(2)}s`,
              "--dur": `${b.duration.toFixed(2)}s`,
            } as React.CSSProperties
          }
        >
          {Array.from({ length: 14 }, (_, i) => (
            <i key={i} style={{ rotate: `${(i * 360) / 14}deg` }} />
          ))}
        </span>
      ))}
      {fx.near.map((n) => (
        <span
          key={n.id}
          className="near-petal"
          style={
            {
              left: `${n.x.toFixed(1)}%`,
              width: `${n.size.toFixed(0)}px`,
              height: `${(n.size * 0.7).toFixed(0)}px`,
              animationDelay: `${n.delay.toFixed(2)}s`,
              animationDuration: `${n.duration.toFixed(2)}s`,
              "--drift": `${n.drift.toFixed(0)}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

function Countdown({ to }: { to: Date }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  const left = now === null ? null : Math.max(0, to.getTime() - now);
  const parts =
    left === null
      ? ["--", "--", "--", "--"]
      : [
          Math.floor(left / 86400000),
          Math.floor(left / 3600000) % 24,
          Math.floor(left / 60000) % 60,
          Math.floor(left / 1000) % 60,
        ].map((n) => String(n).padStart(2, "0"));

  return (
    <div className="countdown" role="timer" aria-label="Time until the celebrations begin">
      {["Days", "Hours", "Min", "Sec"].map((label, i) => (
        <div key={label}>
          <strong>{parts[i]}</strong>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * The walking couple, seen from behind. One drawing cut into four pieces (his two legs,
 * his body, and her) that move on their own, so every step is the same clean shape.
 */
function Walkers() {
  return (
    <div className="walkers" aria-hidden="true">
      <i className="walkers-shadow" />
      <div className="walkers-sway">
        <div className="walkers-part walkers-leg-l" />
        <div className="walkers-part walkers-leg-r" />
        <div className="walkers-part walkers-groom" />
        <div className="walkers-part walkers-bride" />
      </div>
    </div>
  );
}

/** A Google Calendar link for an all-day event on that date. */
function calendarLink(event: WeddingEvent) {
  const start = parseDate(event.date);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
  const stamp = (d: Date) =>
    `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${event.title} – ${wedding.groom} & ${wedding.bride}`,
    dates: `${stamp(start)}/${stamp(end)}`,
    details: event.note,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** One event as a full-screen illustrated scene with its details on a glass panel. */
function EventScene({ event, z, on }: { event: WeddingEvent; z: number; on: boolean }) {
  const date = parseDate(event.date);
  return (
    <section
      className={`plate theme-${event.key} ${on ? "is-on" : ""}`}
      data-z={z}
      data-kind="plate"
      style={{ transform: `translate(-50%, -50%) translateZ(${z}px)` }}
    >
      <div className="plate-art">
        <Image src={`/scenes/${event.key}.webp`} alt="" fill sizes="(max-aspect-ratio: 2/3) 110vw, 80vh" />
      </div>
      <Petals count={14} seed={event.title.length} />
      <header className="plate-head">
        <p className="card-urdu" lang="ur" dir="rtl">
          {event.urdu}
        </p>
        <h2 className="card-title">{event.title}</h2>
        <Divider />
      </header>
      <footer className="plate-info">
        <p className="plate-note">{event.note}</p>
        <div className="plate-when">
          <span>{date.toLocaleDateString("en-GB", { weekday: "long" })}</span>
          <strong>{date.getDate()}</strong>
          <span>
            {date.toLocaleDateString("en-GB", { month: "long" })} {date.getFullYear()}
          </span>
        </div>
        <p className="plate-where">
          <span>{event.time}</span>
          <i aria-hidden="true" />
          <span>{event.venue}</span>
        </p>
        <a className="plate-save" href={calendarLink(event)} target="_blank" rel="noopener noreferrer">
          Save the date
        </a>
      </footer>
    </section>
  );
}

export default function Invitation() {
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const firstStopRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const { events, closing } = wedding;
  // Stops: cover, one per event, closing card.
  const stops = ["cover", ...events.map((e) => e.key), "final"];
  const lastZ = -(stops.length - 1) * GAP;
  const firstDate = parseDate(events[0].date);

  const sparkles = useMemo(() => {
    const rand = seeded(7);
    return Array.from({ length: 46 }, (_, i) => ({
      id: i,
      x: (rand() - 0.5) * 130,
      y: (rand() - 0.5) * 130,
      z: -rand() * (stops.length - 0.4) * GAP + 300,
      size: 2 + rand() * 4,
      delay: rand() * 4,
    }));
  }, [stops.length]);

  useEffect(() => {
    const stage = stageRef.current;
    const world = worldRef.current;
    if (!stage || !world) return;

    const root = document.documentElement;
    root.classList.add("invite-scroll");
    window.scrollTo(0, 0);

    const layers = Array.from(stage.querySelectorAll<HTMLElement>("[data-z]")).map((el) => ({
      el,
      z: Number(el.dataset.z),
      kind: el.dataset.kind,
    }));
    const backdrops = Array.from(stage.querySelectorAll<HTMLElement>(".backdrop"));
    const hint = stage.querySelector<HTMLElement>(".scroll-hint");
    const bar = stage.querySelector<HTMLElement>(".journey-fill");
    const walkers = stage.querySelector<HTMLElement>(".walkers");

    const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
    const ramp = (v: number, from: number, to: number) => clamp01((v - from) / (to - from));

    let p = 0;
    let tiltX = 0;
    let tiltY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let shown = -1;
    let raf = 0;
    const started = performance.now();
    let last = started;

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer);

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const stopHeight = firstStopRef.current?.offsetHeight || window.innerHeight;
      const target = Math.min(stops.length - 1, Math.max(0, window.scrollY / stopHeight));
      // Ease toward the scroll position at the same speed whatever the frame rate.
      const nowMs = performance.now();
      const dt = Math.min(0.25, (nowMs - last) / 1000);
      last = nowMs;
      p += (target - p) * (1 - Math.exp(-dt * 7));
      if (Math.abs(target - p) < 0.0004) p = target;
      const cam = p * GAP;

      // A slow sway (so phones get depth too) plus a tilt that follows the mouse.
      const t = (performance.now() - started) / 1000;
      tiltY += (pointerX * 6 + Math.sin(t * 0.55) * 1.6 - tiltY) * 0.06;
      tiltX += (-pointerY * 4 + Math.cos(t * 0.45) * 1.1 - tiltX) * 0.06;
      world.style.transform = `rotateX(${tiltX.toFixed(3)}deg) rotateY(${tiltY.toFixed(3)}deg) translateZ(${cam.toFixed(1)}px)`;

      for (const layer of layers) {
        const rel = cam + layer.z; // 0 = in focus, negative = still ahead, positive = passing the camera
        const opacity =
          layer.kind === "scene"
            ? 1 - ramp(rel, 380, 760) // stays solid while you zoom into its doorway
            : // a far picture that grows as you walk toward it, then you pass through it
              ramp(rel, -GAP * 0.55, -GAP * 0.15) * (1 - ramp(rel, 380, 760));
        const visible = opacity > 0.01;
        layer.el.style.opacity = opacity.toFixed(3);
        layer.el.style.visibility = visible ? "visible" : "hidden";
        if (layer.kind === "plate") layer.el.style.pointerEvents = Math.abs(rel) < 140 ? "auto" : "none";
      }

      backdrops.forEach((el, i) => {
        el.style.opacity = clamp01(1 - Math.abs(p - i)).toFixed(3);
      });
      if (bar) bar.style.transform = `scaleX(${(p / (stops.length - 1)).toFixed(4)})`;
      // The couple shows on the opening and while you travel; they step aside once a scene is reached.
      if (walkers) {
        const away = Math.abs(p - Math.round(p));
        const show = Math.max(1 - ramp(p, 0.25, 0.45), ramp(away, 0.08, 0.22));
        walkers.style.opacity = show.toFixed(3);
      }
      if (hint) hint.style.opacity = (1 - ramp(p, 0.02, 0.25)).toFixed(3);

      const nearest = Math.round(p);
      if (nearest !== shown) {
        shown = nearest;
        setActive(nearest);
      }
    };
    frame();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      root.classList.remove("invite-scroll");
    };
  }, [stops.length]);

  const goTo = (i: number) => {
    const stopHeight = firstStopRef.current?.offsetHeight || window.innerHeight;
    window.scrollTo({ top: i * stopHeight, behavior: "smooth" });
  };

  const centred = (z: number) => ({ transform: `translate(-50%, -50%) translateZ(${z}px)` });

  return (
    <>
      <div className="stage" ref={stageRef}>
        {stops.map((key) => (
          <div key={key} className={`backdrop theme-${key}`} aria-hidden="true" />
        ))}

        <div className="world" ref={worldRef}>
          {sparkles.map((s) => (
            <span
              key={s.id}
              className="sparkle"
              aria-hidden="true"
              style={{
                left: `calc(50% + ${s.x.toFixed(2)}vw)`,
                top: `calc(50% + ${s.y.toFixed(2)}vh)`,
                width: s.size.toFixed(1) + "px",
                height: s.size.toFixed(1) + "px",
                transform: `translateZ(${s.z.toFixed(0)}px)`,
                animationDelay: `${s.delay.toFixed(2)}s`,
              }}
            />
          ))}

          {/* Opening scene: the couple walking toward the stage. Scrolling zooms into its doorway. */}
          <section className="scene theme-cover" data-z={0} data-kind="scene" style={centred(0)}>
            <div className="scene-zoom">
              <Image src="/scenes/stage.webp" alt="" fill priority sizes="(max-aspect-ratio: 2/3) 110vw, 80vh" />
            </div>
            <SceneFx />
            <Petals count={26} seed={3} />
            <div className="scene-text">
              <p className="card-urdu bismillah" lang="ar" dir="rtl">
                بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
              </p>
              <p className="card-kicker">{wedding.tagline}</p>
              <h1 className="card-names">
                {wedding.groom}
                <span>&amp;</span>
                {wedding.bride}
              </h1>
              <Divider />
              <p className="card-range">
                {firstDate.getDate()} – {parseDate(events[events.length - 1].date).getDate()}{" "}
                {firstDate.toLocaleDateString("en-GB", { month: "long" })} {firstDate.getFullYear()}
              </p>
            </div>
          </section>

          {events.map((event, i) => (
            <EventScene key={event.key} event={event} z={-(i + 1) * GAP} on={active === i + 1} />
          ))}

          {/* Closing card */}
          <section className={`plate plate-final theme-final ${active === stops.length - 1 ? "is-on" : ""}`} data-z={lastZ} data-kind="plate" style={centred(lastZ)}>
            <div className="plate-art">
              <Image src="/scenes/stage.webp" alt="" fill sizes="(max-aspect-ratio: 2/3) 110vw, 80vh" />
            </div>
            <Petals count={14} seed={9} />
            <div className="plate-closing">
            <p className="card-kicker">The celebrations begin in</p>
            <Countdown to={firstDate} />
            <Divider />
            <ul className="card-summary">
              {events.map((event) => {
                const d = parseDate(event.date);
                return (
                  <li key={event.key}>
                    <span>{event.title}</span>
                    <span>
                      {d.getDate()} {d.toLocaleDateString("en-GB", { month: "short" })}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="card-lead">{closing.message}</p>
            {(closing.rsvpWhatsApp || closing.mapUrl) && (
              <div className="card-actions">
                {closing.rsvpWhatsApp && (
                  <a
                    href={`https://wa.me/${closing.rsvpWhatsApp}?text=${encodeURIComponent(
                      `Assalam o Alaikum! We will be attending the wedding of ${wedding.groom} & ${wedding.bride}.`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    RSVP on WhatsApp
                  </a>
                )}
                {closing.mapUrl && (
                  <a href={closing.mapUrl} target="_blank" rel="noopener noreferrer">
                    Venue Map
                  </a>
                )}
              </div>
            )}
            <p className="card-sign">
              With love,
              <strong>
                {wedding.groom} &amp; {wedding.bride}
              </strong>
            </p>
            </div>
          </section>
        </div>

        {/* The couple stays with you: they walk whenever you move between scenes. */}
        <Walkers />

        <div className="scroll-hint" aria-hidden="true">
          <span>Scroll to enter</span>
          <i />
        </div>

        <MusicToggle />

        <nav className="journey" aria-label="Invitation sections">
          <i className="journey-fill" aria-hidden="true" />
          {stops.map((key, i) => (
            <button
              key={key}
              type="button"
              className={i === active ? "is-active" : i < active ? "is-done" : ""}
              aria-current={i === active ? "true" : undefined}
              onClick={() => goTo(i)}
            >
              <span>{key === "cover" ? "Welcome" : key === "final" ? "Together" : events[i - 1].title}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Invisible scroll track: one screen per card, each swipe lands on the next. */}
      <div className="track" aria-hidden="true">
        {stops.map((key, i) => (
          <div key={key} className="track-stop" ref={i === 0 ? firstStopRef : undefined} />
        ))}
      </div>
    </>
  );
}
