import { useEffect, useRef } from "react";

// Pixel grids. The wide sample is 2x the sensor in each direction; the SIM panel shows its central crop.
const WW = 420, WH = 168;            // extended scene
const SW = 210, SH = 84;             // sensor (dashed box), centred in the scene
const OX = (WW - SW) / 2, OY = (WH - SH) / 2;
const LW = 240, LH = 136;            // SIM panels
const LX = (WW - LW) / 2, LY = (WH - LH) / 2;
const PERIOD = 38, PHASE_HOLD = 2.4, PHASE_MOVE = 0.6;
const BUILD = 5.5, HOLD_END = 8.2, CYCLE = 9, RAMP = 0.35;
const PURPLE = [205, 95, 255], CORAL = [255, 122, 89], WARM = [255, 150, 118];

function rng(seed) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Synthetic filament network (neuron-like sample), returned as intensities 0..1 on the wide grid.
function makeSample() {
  const c = document.createElement("canvas"); c.width = WW; c.height = WH;
  const g = c.getContext("2d"), r = rng(11);
  g.fillStyle = "#000"; g.fillRect(0, 0, WW, WH);
  g.strokeStyle = "rgba(255,255,255,.9)"; g.shadowColor = "#fff"; g.shadowBlur = 7; g.lineCap = "round";
  const walk = (x, y, ang, steps, width) => {
    g.lineWidth = width; g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < steps; i++) {
      ang += (r() - 0.5) * 0.5; x += Math.cos(ang) * 6; y += Math.sin(ang) * 6; g.lineTo(x, y);
      if (width > 1.2 && r() < 0.07) { g.stroke(); walk(x, y, ang + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.6), 18 + r() * 25, width * 0.7); g.lineWidth = width; g.beginPath(); g.moveTo(x, y); }
    }
    g.stroke();
  };
  for (let i = 0; i < 5; i++) { const x = r() * WW, y = r() * WH; const a = r() * Math.PI * 2; walk(x, y, a, 45, 2.3); walk(x, y, a + Math.PI + (r() - 0.5), 45, 2.3); }
  g.shadowBlur = 0;
  for (let i = 0; i < 5; i++) { const x = r() * WW, y = r() * WH, rad = 3 + r() * 3; const rg = g.createRadialGradient(x, y, 0, x, y, rad * 2.2); rg.addColorStop(0, "rgba(255,255,255,.9)"); rg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = rg; g.fillRect(x - rad * 3, y - rad * 3, rad * 6, rad * 6); }
  const d = g.getImageData(0, 0, WW, WH).data, s = new Float32Array(WW * WH);
  for (let i = 0; i < s.length; i++) s[i] = d[i * 4] / 255;
  return s;
}

// Multi-point impulse response: shifts (dx, dy) on a jittered grid; the first point is the on-axis one.
function makeMpir() {
  const r = rng(5), pts = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) pts.push([Math.round(-100 + (i + 0.5) * (200 / 6) + (r() - 0.5) * 20), Math.round(-40 + (j + 0.5) * 20 + (r() - 0.5) * 12)]);
  for (let i = pts.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [pts[i], pts[k]] = [pts[k], pts[i]]; }
  pts[0] = [0, 0];
  return pts;
}

const smooth = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

export const SimVsFovSim = () => {
  const refs = { illum: useRef(null), simSample: useRef(null), simMeas: useRef(null), mpir: useRef(null), wide: useRef(null), fovMeas: useRef(null), phase: useRef(null), count: useRef(null), root: useRef(null) };
  useEffect(() => {
    const S = makeSample(), P = makeMpir();
    const ctx = (k) => refs[k].current.getContext("2d");
    const paint = (c, w, h, fn, rgb) => { const im = c.createImageData(w, h), d = im.data; for (let i = 0; i < w * h; i++) { const v = Math.min(1, fn(i)); d[i * 4] = rgb[0] * v; d[i * 4 + 1] = rgb[1] * v; d[i * 4 + 2] = rgb[2] * v; d[i * 4 + 3] = 255; } c.putImageData(im, 0, 0); };
    const cIll = ctx("illum"), cSm = ctx("simMeas"), cMp = ctx("mpir"), cFm = ctx("fovMeas");
    const crop = new Float32Array(LW * LH);
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) crop[y * LW + x] = S[(y + LY) * WW + x + LX];
    const cSs = ctx("simSample"), cWd = ctx("wide");
    const ill = new Float32Array(LW), meas = new Float32Array(SW * SH), wts = new Float32Array(P.length);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, visible = true, t0 = performance.now(), lastStep = -1, lastCount = -1;

    const frame = (now) => {
      const t = still ? 0 : (now - t0) / 1000;
      // SIM: measurement = sample x illumination, stepping through three fringe phases
      const step = Math.floor(t / PHASE_HOLD), into = t - step * PHASE_HOLD;
      const phase = (step + smooth((into - (PHASE_HOLD - PHASE_MOVE)) / PHASE_MOVE)) * (2 * Math.PI / 3);
      if (step % 3 !== lastStep) { lastStep = step % 3; refs.phase.current.textContent = `${lastStep * 120}°`; }
      // the sample panels are repainted every frame so they can never be left blank
      paint(cSs, LW, LH, (i) => crop[i] * 1.7, PURPLE);
      paint(cWd, WW, WH, (i) => S[i] * 1.7, PURPLE);
      for (let x = 0; x < LW; x++) ill[x] = 0.5 * (1 + Math.cos((2 * Math.PI * x) / PERIOD + phase));
      paint(cIll, LW, LH, (i) => ill[i % LW], CORAL);
      paint(cSm, LW, LH, (i) => crop[i] * ill[i % LW] * 1.6, WARM);

      // Extended FoV: measurement = (sample * MPIR) seen by the sensor = sum of shifted copies of the wide scene
      const tc = still ? HOLD_END - 1 : t % CYCLE, fade = 1 - smooth((tc - HOLD_END) / (CYCLE - HOLD_END));
      let sum = 0, on = 0;
      P.forEach((_, k) => { wts[k] = smooth((tc - (k * BUILD) / P.length) / RAMP) * fade; sum += wts[k]; if (wts[k] > 0.5) on++; });
      if (on !== lastCount) { lastCount = on; refs.count.current.textContent = `${on} / ${P.length} POINTS`; }
      meas.fill(0);
      P.forEach(([dx, dy], k) => { const w = wts[k]; if (w <= 0) return; for (let y = 0; y < SH; y++) { const row = (y + OY - dy) * WW + OX - dx, out = y * SW; for (let x = 0; x < SW; x++) meas[out + x] += w * S[row + x]; } });
      const gain = 1.4 / (1 + 0.5 * sum);
      paint(cFm, SW, SH, (i) => meas[i] * gain, PURPLE);
      cMp.clearRect(0, 0, WW, WH);
      P.forEach(([dx, dy], k) => { const x = WW / 2 + dx, y = WH / 2 + dy, w = wts[k]; cMp.strokeStyle = "rgba(245,243,237,.16)"; cMp.lineWidth = 1; cMp.beginPath(); cMp.arc(x, y, 3, 0, Math.PI * 2); cMp.stroke(); if (w > 0) { const g = cMp.createRadialGradient(x, y, 0, x, y, 9); g.addColorStop(0, `rgba(255,170,140,${w})`); g.addColorStop(0.35, `rgba(255,122,89,${0.8 * w})`); g.addColorStop(1, "rgba(255,122,89,0)"); cMp.fillStyle = g; cMp.fillRect(x - 9, y - 9, 18, 18); } });
      if (!still && visible) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible) raf = requestAnimationFrame(frame); });
    io.observe(refs.root.current);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="svf" ref={refs.root} data-testid="sim-vs-fov-simulation" role="img" aria-label="Live simulation comparing SIM, where the sample is multiplied by a fringe illumination, with extended field-of-view imaging, where the sample is convolved with a multi-point impulse response to give a scrambled measurement">
      <span className="svf-divider" />
      <span className="svf-pill svf-l" style={{ gridRow: 1 }} data-testid="svf-sim-title">SIM</span>
      <span className="svf-pill svf-r" style={{ gridRow: 1 }} data-testid="svf-fov-title">Extended FOV</span>
      <span className="svf-sub svf-l" style={{ gridRow: 2 }}>φ = <b ref={refs.phase} data-testid="svf-phase">0°</b></span>
      <span className="svf-sub svf-r" style={{ gridRow: 2 }}>MPIR · <b ref={refs.count} data-testid="svf-point-count">0 / 24 POINTS</b></span>
      <span className="svf-label" style={{ gridRow: 3 }}>Illumination</span>
      <canvas className="svf-l" style={{ gridRow: 3 }} ref={refs.illum} width={LW} height={LH} />
      <canvas className="svf-r svf-mpir" style={{ gridRow: 3 }} ref={refs.mpir} width={WW} height={WH} />
      <span className="svf-op svf-l" style={{ gridRow: 4 }}><i>×</i>MULTIPLICATION</span>
      <span className="svf-op svf-r" style={{ gridRow: 4 }}><i className="svf-conv">∗</i>CONVOLUTION</span>
      <span className="svf-label" style={{ gridRow: 5 }}>Sample</span>
      <canvas className="svf-l" data-testid="svf-sim-sample" style={{ gridRow: 5 }} ref={refs.simSample} width={LW} height={LH} />
      <div className="svf-r svf-wide" style={{ gridRow: 5 }}><canvas data-testid="svf-fov-sample" ref={refs.wide} width={WW} height={WH} /><span className="svf-sensor" data-testid="svf-sensor-box"><em>SENSOR</em></span></div>
      <span className="svf-op svf-l" style={{ gridRow: 6 }}><i>↓</i></span>
      <span className="svf-op svf-r" style={{ gridRow: 6 }}><i>↓</i></span>
      <span className="svf-label" style={{ gridRow: 7 }}>Measurement</span>
      <canvas className="svf-l" data-testid="svf-sim-measurement" style={{ gridRow: 7 }} ref={refs.simMeas} width={LW} height={LH} />
      <div className="svf-r svf-meas" style={{ gridRow: 7 }}><canvas data-testid="svf-fov-measurement" ref={refs.fovMeas} width={SW} height={SH} /></div>
    </div>
  );
};
