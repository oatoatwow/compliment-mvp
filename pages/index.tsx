// pages/index.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { COMPLIMENTS, Lang, pickRandom } from "../lib/compliments";

type UI = {
  title: string;
  badge: string;
  subtitle: string;
  spin: string;
  copy: string;
  tip: string;
  howTitle: string;
  howText: string;
  qrTitle: string;
  qrText: string;
  reset: string;
  copied: string;
  readyText: string;
  music: string;
  musicOn: string;
  langBtn: string;
};

const UI_TEXT: Record<Lang, UI> = {
  th: {
    title: "คำชมดีสามารถซื้อได้ ✨",
    badge: "MVP: สุ่มคำชมก่อน (ยังไม่เปิดจ่ายเงินจริง) • กดแล้วรับพลังใจ",
    subtitle: "บางครั้งเราไม่ต้องการคำตอบ… แค่ต้องการ “คำชมที่ใช่” สักประโยค 💜",
    spin: "🎁 สุ่มคำชมให้หน่อย",
    copy: "📋 คัดลอกคำชม",
    tip: "ทิป: เปิดเสียง Relaxing แล้วค่อยกดสุ่ม จะฟีลดีขึ้นอีก 🎧",
    howTitle: "How it works",
    howText: "กด “สุ่มคำชม” → มีเอฟเฟกต์/เสียงคลิกเบาๆ → คำชมจะค่อยๆ โผล่แบบพิมพ์ทีละตัว (MVP ยังไม่มีจ่ายเงินจริง)",
    qrTitle: "Future payment (QR)",
    qrText: "เฟสถัดไป: สแกนจ่าย → ปลดล็อกคำชม 1 ครั้ง/ครั้งละ 10 บาท (ตอนนี้ยังไม่เชื่อม TrueMoney)",
    reset: "รีเซ็ตข้อความ",
    copied: "✅ คัดลอกแล้ว",
    readyText: "พร้อมแล้วกดปุ่มด้านล่าง เพื่อสุ่มคำชมแบบมีเอฟเฟกต์ ✨",
    music: "🎵 Relaxing",
    musicOn: "🎵 Relaxing: ON",
    langBtn: "🌐 ไทย",
  },
  en: {
    title: "Compliments you can buy ✨",
    badge: "MVP: random compliments (payment not enabled yet) • instant good vibes",
    subtitle: "Sometimes you don’t need answers… just the right compliment 💜",
    spin: "🎁 Give me a compliment",
    copy: "📋 Copy compliment",
    tip: "Tip: turn on Relaxing sound, then press the button 🎧",
    howTitle: "How it works",
    howText: "Press “Random compliment” → subtle effect + click → message appears with a typewriter reveal (MVP only, no payment yet)",
    qrTitle: "Future payment (QR)",
    qrText: "Next: pay via QR → unlock 1 compliment per payment (e.g., 10 THB) (not connected yet)",
    reset: "Reset message",
    copied: "✅ Copied",
    readyText: "Ready? Press the button for a compliment with effects ✨",
    music: "🎵 Relaxing",
    musicOn: "🎵 Relaxing: ON",
    langBtn: "🌐 English",
  },
};

export default function Home() {
  const [lang, setLang] = useState<Lang>("th");
  const t = UI_TEXT[lang];

  const [text, setText] = useState<string>(t.readyText);
  const [last, setLast] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const [musicOn, setMusicOn] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<any[]>([]);

  // update placeholder text when language changes (only if user hasn't rolled yet)
  useEffect(() => {
    setText((prev) => {
      const thDefault = UI_TEXT.th.readyText;
      const enDefault = UI_TEXT.en.readyText;
      if (prev === thDefault || prev === enDefault) return UI_TEXT[lang].readyText;
      return prev;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const pool = useMemo(() => COMPLIMENTS[lang], [lang]);

  // ------- tiny click sound (no file)
  function clickSound() {
    try {
      const AudioCtx = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
      const ctx = audioCtxRef.current || new AudioCtx();
      audioCtxRef.current = ctx;

      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = 520;
      g.gain.value = 0.0001;
      o.connect(g);
      g.connect(ctx.destination);

      const t0 = ctx.currentTime;
      o.start();
      g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.10);
      o.stop(t0 + 0.11);
    } catch {}
  }

  // ------- Lofi generator (no mp3) -------
function startLofi() {
  const AudioCtx = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
  const ctx = audioCtxRef.current || new AudioCtx();
  audioCtxRef.current = ctx;

  // master
  const master = ctx.createGain();
  master.gain.value = 0.16;
  master.connect(ctx.destination);

  // gentle compression
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -22;
  comp.knee.value = 18;
  comp.ratio.value = 3.2;
  comp.attack.value = 0.01;
  comp.release.value = 0.18;
  comp.connect(master);

  // ===== Vinyl noise =====
  const bufferSize = 2 * ctx.sampleRate;
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.25;

  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;
  noise.loop = true;

  const noiseLP = ctx.createBiquadFilter();
  noiseLP.type = "lowpass";
  noiseLP.frequency.value = 2200;

  const noiseHP = ctx.createBiquadFilter();
  noiseHP.type = "highpass";
  noiseHP.frequency.value = 120;

  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.12;

  noise.connect(noiseLP);
  noiseLP.connect(noiseHP);
  noiseHP.connect(noiseGain);
  noiseGain.connect(comp);

  // tiny crackle (random clicks)
  const crackleGain = ctx.createGain();
  crackleGain.gain.value = 0.0;
  crackleGain.connect(comp);

  function crackleTick() {
    if (!nodesRef.current.length) return;
    const t0 = ctx.currentTime;
    crackleGain.gain.setValueAtTime(0.0001, t0);
    crackleGain.gain.exponentialRampToValueAtTime(0.08, t0 + 0.002);
    crackleGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.012);
    setTimeout(crackleTick, 220 + Math.random() * 900);
  }

  // ===== Chords (soft, lowpassed) =====
  const chordBus = ctx.createGain();
  chordBus.gain.value = 0.20;

  const chordLP = ctx.createBiquadFilter();
  chordLP.type = "lowpass";
  chordLP.frequency.value = measuredMobile() ? 1100 : 1400;
  chordBus.connect(chordLP);
  chordLP.connect(comp);

  // simple lo-fi-ish progression in C major: Am7 -> Dm7 -> G7 -> Cmaj7
  const prog: number[][] = [
    [220.0, 261.63, 329.63, 392.0],       // Am7-ish (A3 C4 E4 G4)
    [293.66, 349.23, 392.0, 440.0],       // Dm7-ish (D4 F4 G4 A4)
    [196.0, 246.94, 293.66, 349.23],      // G7-ish (G3 B3 D4 F4)
    [261.63, 329.63, 392.0, 493.88],      // Cmaj7 (C4 E4 G4 B4)
  ];
  let step = 0;

  const chordGainPerVoice = 0.07;

  const voices = (freqs: number[]) => {
    return freqs.map((f) => {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = f;

      const g = ctx.createGain();
      g.gain.value = 0.0001;

      // wow/flutter (slow pitch wobble)
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.12 + Math.random() * 0.08;

      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 2.2;

      lfo.connect(lfoGain);
      lfoGain.connect(o.frequency);

      o.connect(g);
      g.connect(chordBus);

      o.start();
      lfo.start();

      return { o, g, lfo, lfoGain };
    });
  };

  let currentVoices = voices(prog[0]);

  function setChord(next: number[]) {
    const now = ctx.currentTime;

    // fade out old
    currentVoices.forEach(({ g }) => {
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    });

    // create new voices & fade in
    const newVoices = voices(next);
    newVoices.forEach(({ g }) => {
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(chordGainPerVoice, now + 0.16);
    });

    // stop old oscillators a bit later
    setTimeout(() => {
      try {
        currentVoices.forEach(({ o, lfo }) => {
          o.stop();
          lfo.stop();
        });
      } catch {}
      currentVoices = newVoices;
    }, 260);
  }

  // ===== Beat (very soft) =====
  const beatBus = ctx.createGain();
  beatBus.gain.value = 0.22;
  beatBus.connect(comp);

  function kick(at: number) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(110, at);
    o.frequency.exponentialRampToValueAtTime(48, at + 0.09);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.65, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
    o.connect(g);
    g.connect(beatBus);
    o.start(at);
    o.stop(at + 0.20);
  }

  function hat(at: number) {
    // filtered noise burst
    const b = ctx.createBuffer(1, 0.02 * ctx.sampleRate, ctx.sampleRate);
    const ch = b.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1);

    const s = ctx.createBufferSource();
    s.buffer = b;

    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7000;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.20, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.03);

    s.connect(hp);
    hp.connect(g);
    g.connect(beatBus);

    s.start(at);
    s.stop(at + 0.05);
  }

  function snare(at: number) {
    // noise + tone
    const b = ctx.createBuffer(1, 0.10 * ctx.sampleRate, ctx.sampleRate);
    const ch = b.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * 0.65;

    const s = ctx.createBufferSource();
    s.buffer = b;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.28, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.12);

    s.connect(bp);
    bp.connect(g);
    g.connect(beatBus);

    // little body tone
    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(220, at);
    og.gain.setValueAtTime(0.0001, at);
    og.gain.exponentialRampToValueAtTime(0.10, at + 0.01);
    og.gain.exponentialRampToValueAtTime(0.0001, at + 0.10);
    o.connect(og);
    og.connect(beatBus);

    s.start(at);
    s.stop(at + 0.14);
    o.start(at);
    o.stop(at + 0.14);
  }

  // scheduling loop
  const bpm = 78;
  const stepDur = 60 / bpm / 2; // 8th note
  let nextTime = ctx.currentTime + 0.05;
  let tick = 0;
  let running = true;

  function scheduler() {
    if (!running) return;
    const now = ctx.currentTime;

    while (nextTime < now + 0.12) {
      // simple pattern: kick on 1, (and sometimes), snare on 3, hats on offbeats
      const isBarStart = tick % 16 === 0; // 2 bars of 8th
      const pos = tick % 8;

      if (pos === 0) kick(nextTime);
      if (pos === 4) snare(nextTime);
      if (pos % 2 === 1) hat(nextTime); // offbeat hats

      // chord change every 2 bars
      if (isBarStart) {
        setChord(prog[step % prog.length]);
        step++;
      }

      tick++;
      nextTime += stepDur;
    }

    setTimeout(scheduler, 35);
  }

  // helper to detect mobile to soften highs
  function measuredMobile() {
    return typeof window !== "undefined" && window.innerWidth < 560;
  }

  noise.start();
  crackleTick();
  scheduler();

  // keep references for stopping
  nodesRef.current = [
    master,
    comp,
    noise,
    noiseLP,
    noiseHP,
    noiseGain,
    crackleGain,
    chordBus,
    chordLP,
    beatBus,
    { stopAll: () => { running = false; } },
    // keep current voices container
    { getVoices: () => currentVoices },
  ];
}

function stopLofi() {
  const ctx = audioCtxRef.current;
  if (!ctx) return;

  const nodes = nodesRef.current;
  const master = nodes[0];
  const stopper = nodes.find((n) => n?.stopAll)?.stopAll;
  const voicesGetter = nodes.find((n) => n?.getVoices)?.getVoices;

  try { if (stopper) stopper(); } catch {}

  const now = ctx.currentTime;
  try {
    if (master?.gain) {
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 1.0);
    }
  } catch {}

  setTimeout(() => {
    try {
      // stop chord voices
      const vs = voicesGetter ? voicesGetter() : [];
      vs.forEach(({ o, lfo }: any) => {
        try { o.stop(); } catch {}
        try { lfo.stop(); } catch {}
      });

      // stop buffer sources if any
      nodes.forEach((n: any) => {
        if (n && typeof n.stop === "function") {
          try { n.stop(); } catch {}
        }
      });
    } catch {}

    nodesRef.current = [];
  }, 1100);
}

  async function typewriter(next: string) {
    setText(""); // clear first
    const speed = 18;
    for (let i = 0; i < next.length; i++) {
      setText((prev) => prev + next[i]);
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, speed));
    }
  }

  function throwConfetti() {
    const wrap = document.getElementById("confetti");
    if (!wrap) return;

    const N = 18;
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.43;

    for (let i = 0; i < N; i++) {
      const p = document.createElement("div");
      p.className = "piece";
      const size = 6 + Math.random() * 10;
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;

      const hue = Math.floor(Math.random() * 360);
      p.style.background = `hsl(${hue} 90% 70%)`;

      const x0 = `${cx + (Math.random() * 40 - 20)}px`;
      const y0 = `${cy + (Math.random() * 20 - 10)}px`;
      const x1 = `${cx + (Math.random() * 360 - 180)}px`;
      const y1 = `${cy + (220 + Math.random() * 240)}px`;
      p.style.setProperty("--x0", x0);
      p.style.setProperty("--y0", y0);
      p.style.setProperty("--x1", x1);
      p.style.setProperty("--y1", y1);

      wrap.appendChild(p);
      p.addEventListener("animationend", () => p.remove());
    }
  }

  async function onSpin() {
    clickSound();
    setBusy(true);

    // subtle delay for drama
    await new Promise((r) => setTimeout(r, 240));

    const next = pickRandom(pool, last);
    setLast(next);

    throwConfetti();
    await typewriter(next);

    setBusy(false);
  }

  async function onCopy() {
    clickSound();
    try {
      await navigator.clipboard.writeText(text.trim());
      const old = t.copy;
      // quick feedback
      const btn = document.getElementById("copyBtn");
      if (btn) btn.textContent = t.copied;
      setTimeout(() => {
        if (btn) btn.textContent = old;
      }, 900);
    } catch {
      alert(lang === "th" ? "คัดลอกไม่สำเร็จ (เบราว์เซอร์บล็อก)" : "Copy failed (browser blocked).");
    }
  }

  function toggleLang() {
    clickSound();
    setLang((p) => (p === "th" ? "en" : "th"));
  }

  function toggleMusic() {
    clickSound();
    setMusicOn((prev) => {
      const next = !prev;
      if (next) startLofi();
      else stopLofi();
      return next;
    });
  }

  function reset() {
    clickSound();
    setText(t.readyText);
    setLast("");
  }

  return (
    <>
      <div className="noise" />
      <div className="confetti" id="confetti" />

      <main className="wrap">
        <div className="container">
          <header className="header">
            <div className="brand">
              <div className="title">{t.title}</div>
              <div className="badge">{t.badge}</div>
            </div>

            <div className="tools">
              <button className={`pill ${lang === "en" ? "pressed" : ""}`} onClick={toggleLang}>
                {t.langBtn}
              </button>
              <button className={`pill ${musicOn ? "pressed" : ""}`} onClick={toggleMusic}>
                {musicOn ? t.musicOn : t.music}
              </button>
            </div>
          </header>

          <section className="grid">
            <div className="card pad hero">
              <div className="sub">{t.subtitle}</div>

              <div className={`box ${busy ? "burst" : ""}`}>
                <div className="glow" />
                <div className={`compliment ${busy ? "" : "pop"}`}>{text}</div>
              </div>

              <div className="ctaRow">
                <button className="bigbtn" onClick={onSpin} disabled={busy}>
                  <span className="shine" aria-hidden="true" />
                  {busy ? "⏳ ..." : t.spin}
                </button>
                <button className="secondary" id="copyBtn" onClick={onCopy}>
                  {t.copy}
                </button>
              </div>

              <div className="hint">{t.tip}</div>
            </div>

            <aside className="side">
              <div className="card mini">
                <h3>{t.howTitle}</h3>
                <div className="small">{t.howText}</div>
              </div>

              <div className="card mini">
                <h3>{t.qrTitle}</h3>
                <div className="qr">
                  <div className="fake">QR PLACEHOLDER</div>
                  <div className="small">{t.qrText}</div>
                </div>
              </div>
            </aside>
          </section>

          <footer className="footer">
            <div>Made for happiness • {lang.toUpperCase()}</div>
            <button className="link" onClick={reset}>
              {t.reset}
            </button>
          </footer>
        </div>
      </main>

      <style jsx global>{`
        :root {
          --bg1: #0b1220;
          --bg2: #0f1a33;
          --card: #0e1730cc;
          --stroke: #ffffff14;
          --text: #eaf0ff;
          --muted: #b8c3e6;
          --accent: #7c5cff;
          --accent2: #34d399;
          --shadow: 0 18px 60px rgba(0, 0, 0, 0.45);
          --radius: 22px;
        }
        * { box-sizing: border-box; }
        html, body { height: 100%; }
        body {
          margin: 0;
          font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, "Helvetica Neue", Arial;
          color: var(--text);
          overflow-x: hidden;
          background:
            radial-gradient(1200px 700px at 10% 0%, rgba(124, 92, 255, .35), transparent 55%),
            radial-gradient(1000px 700px at 90% 10%, rgba(52, 211, 153, .22), transparent 60%),
            radial-gradient(900px 600px at 50% 120%, rgba(255, 77, 109, .18), transparent 55%),
            linear-gradient(140deg, var(--bg1), var(--bg2));
        }
        .noise {
          pointer-events: none;
          position: fixed;
          inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='.25'/%3E%3C/svg%3E");
          mix-blend-mode: overlay;
          opacity: 0.14;
        }
        .confetti {
          position: fixed;
          inset: 0;
          pointer-events: none;
          overflow: hidden;
        }
        .piece {
          position: absolute;
          width: 10px;
          height: 10px;
          border-radius: 4px;
          opacity: .95;
          animation: fall 900ms ease-out forwards;
        }
        @keyframes fall {
          0% { transform: translate(var(--x0), var(--y0)) rotate(0deg); opacity: 1; }
          100% { transform: translate(var(--x1), var(--y1)) rotate(220deg); opacity: 0; }
        }

        .wrap {
          min-height: 100%;
          display: grid;
          place-items: center;
          padding: 28px 16px 40px;
        }
        .container {
          width: min(980px, 100%);
          display: grid;
          gap: 18px;
        }
        .header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 14px;
        }
        .brand { display: flex; flex-direction: column; gap: 6px; }
        .title {
          font-size: clamp(26px, 3.4vw, 42px);
          font-weight: 800;
          letter-spacing: .2px;
        }
        .badge {
          font-size: 12px;
          color: var(--muted);
          border: 1px solid var(--stroke);
          background: rgba(255,255,255,.06);
          padding: 7px 10px;
          border-radius: 999px;
          width: fit-content;
        }
        .tools { display: flex; gap: 10px; flex-wrap: wrap; justify-content: flex-end; }
        .pill {
          border: 1px solid var(--stroke);
          background: rgba(255,255,255,.06);
          color: var(--text);
          padding: 10px 12px;
          border-radius: 999px;
          cursor: pointer;
          transition: transform .15s ease, background .2s ease, border-color .2s ease;
          user-select: none;
        }
        .pill:hover { transform: translateY(-1px); background: rgba(255,255,255,.10); border-color: #ffffff2a; }
        .pill:active { transform: translateY(0) scale(.98); }
        .pill.pressed {
          border-color: rgba(124,92,255,.55);
          box-shadow: 0 0 0 4px rgba(124,92,255,.12);
        }

        .grid {
          display: grid;
          grid-template-columns: 1.2fr .8fr;
          gap: 16px;
        }
        @media (max-width: 860px) {
          .grid { grid-template-columns: 1fr; }
        }
        .card {
          background: var(--card);
          border: 1px solid var(--stroke);
          border-radius: var(--radius);
          box-shadow: var(--shadow);
          backdrop-filter: blur(10px);
        }
        .pad { padding: 20px; }
        .hero { position: relative; overflow: hidden; }
        .hero::before {
          content: "";
          position: absolute;
          inset: -2px;
          background:
            radial-gradient(600px 280px at 15% 10%, rgba(124,92,255,.25), transparent 55%),
            radial-gradient(600px 280px at 90% 20%, rgba(52,211,153,.18), transparent 60%);
          opacity: .9;
          pointer-events: none;
        }
        .sub {
          position: relative;
          color: var(--muted);
          line-height: 1.5;
          font-size: 14.5px;
        }
        .box {
          position: relative;
          margin-top: 14px;
          border-radius: 18px;
          border: 1px solid var(--stroke);
          background: rgba(255,255,255,.04);
          padding: 18px;
          min-height: 120px;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          overflow: hidden;
        }
        .glow {
          position: absolute;
          inset: -60px;
          background: radial-gradient(260px 140px at 50% 50%, rgba(124,92,255,.18), transparent 62%);
          opacity: 0;
          transition: opacity .25s ease;
          pointer-events: none;
        }
        .box.burst .glow { opacity: 1; }
        .compliment {
          position: relative;
          font-size: clamp(18px, 2.2vw, 26px);
          font-weight: 750;
          letter-spacing: .1px;
          line-height: 1.35;
        }
        .pop { animation: pop .28s ease-out; }
        @keyframes pop {
          0% { transform: scale(.98); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        .ctaRow {
          position: relative;
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          margin-top: 14px;
        }
        .bigbtn {
          flex: 1;
          min-width: 220px;
          border: 0;
          color: white;
          font-weight: 800;
          letter-spacing: .2px;
          font-size: 16px;
          padding: 14px 16px;
          border-radius: 16px;
          cursor: pointer;
          background:
            radial-gradient(200px 120px at 20% 30%, rgba(255,255,255,.18), transparent 60%),
            linear-gradient(135deg, var(--accent), #4aa3ff);
          box-shadow: 0 14px 40px rgba(124,92,255,.28);
          position: relative;
          overflow: hidden;
          transition: transform .15s ease, filter .2s ease, box-shadow .2s ease;
        }
        .bigbtn:hover { transform: translateY(-2px); filter: brightness(1.05); box-shadow: 0 18px 55px rgba(124,92,255,.35); }
        .bigbtn:active { transform: translateY(0) scale(.98); }
        .bigbtn:disabled { opacity: .7; cursor: not-allowed; transform: none; }
        .shine {
          position: absolute;
          inset: -40% -30%;
          background: linear-gradient(115deg, transparent 30%, rgba(255,255,255,.20) 40%, transparent 55%);
          transform: translateX(-60%) rotate(8deg);
          animation: shine 2.6s ease-in-out infinite;
          pointer-events: none;
        }
        @keyframes shine {
          0% { transform: translateX(-65%) rotate(8deg); opacity: 0; }
          20% { opacity: .9; }
          55% { opacity: .35; }
          100% { transform: translateX(65%) rotate(8deg); opacity: 0; }
        }
        .secondary {
          min-width: 210px;
          border: 1px solid var(--stroke);
          background: rgba(255,255,255,.06);
          color: var(--text);
          font-weight: 700;
          padding: 14px 14px;
          border-radius: 16px;
          cursor: pointer;
          transition: transform .15s ease, background .2s ease, border-color .2s ease;
        }
        .secondary:hover { transform: translateY(-1px); background: rgba(255,255,255,.10); border-color: #ffffff2a; }
        .secondary:active { transform: translateY(0) scale(.98); }

        .hint {
          position: relative;
          margin-top: 10px;
          color: var(--muted);
          font-size: 13px;
          text-align: center;
        }
        .side { display: grid; gap: 12px; }
        .mini { padding: 16px; }
        .mini h3 {
          margin: 0 0 8px;
          font-size: 14px;
          color: var(--muted);
          font-weight: 800;
          letter-spacing: .2px;
          text-transform: uppercase;
        }
        .small { color: var(--muted); font-size: 13px; line-height: 1.45; }
        .qr {
          border-radius: 18px;
          border: 1px dashed rgba(255,255,255,.22);
          background: rgba(255,255,255,.03);
          padding: 16px;
          display: grid;
          gap: 10px;
        }
        .fake {
          height: 170px;
          border-radius: 14px;
          border: 1px solid var(--stroke);
          background:
            repeating-linear-gradient(0deg, rgba(255,255,255,.06), rgba(255,255,255,.06) 6px, rgba(255,255,255,.02) 6px, rgba(255,255,255,.02) 12px),
            radial-gradient(300px 120px at 20% 20%, rgba(52,211,153,.14), transparent 60%),
            radial-gradient(300px 120px at 80% 30%, rgba(124,92,255,.18), transparent 60%);
          display: grid;
          place-items: center;
          color: rgba(255,255,255,.75);
          font-weight: 800;
          letter-spacing: .3px;
        }
        .footer {
          margin-top: 6px;
          color: rgba(255,255,255,.55);
          font-size: 12px;
          display: flex;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          align-items: center;
        }
        .link {
          background: transparent;
          border: none;
          color: rgba(255,255,255,.75);
          cursor: pointer;
          border-bottom: 1px dashed rgba(255,255,255,.25);
          padding: 0;
        }
        .link:hover { color: white; border-bottom-color: rgba(255,255,255,.45); }
        @media (prefers-reduced-motion: reduce) {
          .shine { animation: none; }
          .piece { animation: none; display: none; }
        }
      `}</style>
    </>
  );
}
