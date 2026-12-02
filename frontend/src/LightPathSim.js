import { useEffect, useRef } from "react";

// Drawing units of the schematic image (public/optical-setup-base.png): x 0..17.9, y -5.9..5.3
const W = 17.9, Y_TOP = 5.3, H = 11.2;
const X_LED = 1.05, X_COLL = 3.5, X_FOCUS = 5.0, X_COND = 5.9, X_OBJL = 10.3, X_SLM = 12.7, X_BS = 11.5;
const F = 2.4, Y_TUBE = -2.4, Y_CAM = -4.8, H_COLL = 0.78, H_BAND = 0.42;
const SPOTS = [-0.26, 0, 0.26];
const SLM_INDEX = 5;
const SPEED = 2.6;
const CORAL = "255,122,89", CYAN = "0,230,208";

// One ray: LED -> collector -> intermediate focus -> condenser -> objective -> SLM (Fourier plane)
// -> back to the cube diagonal -> down through the tube lens -> camera sensor.
function rayPath(u, spot) {
  const v = -u * H_BAND;
  const k = v / F;
  const xd = (X_BS - X_SLM * k) / (1 - k);
  const pts = [[X_LED, 0], [X_COLL, u * H_COLL], [X_FOCUS, 0], [X_COND, v], [X_OBJL, v], [X_SLM, 0], [xd, xd - X_BS], [X_BS + u * H_BAND, Y_TUBE], [X_BS + spot, Y_CAM]];
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, total: cum[cum.length - 1] };
}

function pointAt(path, s) {
  const d = Math.max(0, Math.min(path.total, s));
  let i = 1;
  while (i < path.cum.length - 1 && path.cum[i] < d) i++;
  const t = (d - path.cum[i - 1]) / (path.cum[i] - path.cum[i - 1]);
  const a = path.pts[i - 1], b = path.pts[i];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

const newPhoton = (s) => {
  const path = rayPath(Math.random() * 2 - 1, SPOTS[Math.floor(Math.random() * SPOTS.length)]);
  return { path, s: s === undefined ? 0 : s * path.total };
};

export const LightPathSim = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current, ctx = canvas.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const photons = Array.from({ length: 170 }, () => newPhoton(Math.random()));
    const edge = [rayPath(-1, -0.3), rayPath(1, 0.3)];
    let w = 0, h = 0, raf = 0, last = 0, visible = true;
    const px = ([x, y]) => [(x / W) * w, ((Y_TOP - y) / H) * h];
    const fill = (pts, rgb, alpha) => { ctx.beginPath(); pts.forEach((p, i) => { const [x, y] = px(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); ctx.fillStyle = `rgba(${rgb},${alpha})`; ctx.fill(); };
    const resize = () => { const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; w = r.width; h = r.height; canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const beams = () => {
      const [a, b] = edge.map((e) => e.pts);
      for (let i = 0; i < SLM_INDEX; i++) fill([a[i], a[i + 1], b[i + 1], b[i]], CORAL, 0.13);
      for (let i = SLM_INDEX; i < a.length - 1; i++) fill([a[i], a[i + 1], b[i + 1], b[i]], CYAN, 0.08);
    };
    const draw = (now) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0)); last = now;
      const unit = w / W;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
      beams();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      const pulse = 0.55 + 0.45 * Math.sin(now / 260);
      const [sx, sy] = px([X_SLM + 0.03, 0]);
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, unit * 0.9);
      g.addColorStop(0, `rgba(${CYAN},${0.35 * pulse})`); g.addColorStop(1, `rgba(${CYAN},0)`);
      ctx.fillStyle = g; ctx.fillRect(sx - unit, sy - unit, unit * 2, unit * 2);
      SPOTS.forEach((spot, i) => { const [cx, cy] = px([X_BS + spot, Y_CAM]); const c = ctx.createRadialGradient(cx, cy, 0, cx, cy, unit * 0.22); const a = 0.5 + 0.4 * Math.sin(now / 180 + i * 2); c.addColorStop(0, `rgba(${CYAN},${a})`); c.addColorStop(1, `rgba(${CYAN},0)`); ctx.fillStyle = c; ctx.fillRect(cx - unit * 0.22, cy - unit * 0.22, unit * 0.44, unit * 0.44); });
      photons.forEach((p, i) => {
        if (!still) { p.s += SPEED * dt; if (p.s > p.path.total) photons[i] = p = newPhoton(); }
        const rgb = p.s > p.path.cum[SLM_INDEX] ? CYAN : CORAL;
        const head = px(pointAt(p.path, p.s)), mid = px(pointAt(p.path, p.s - 0.14)), tail = px(pointAt(p.path, p.s - 0.28));
        ctx.strokeStyle = `rgba(${rgb},.55)`; ctx.lineWidth = Math.max(1, unit * 0.022);
        ctx.beginPath(); ctx.moveTo(tail[0], tail[1]); ctx.lineTo(mid[0], mid[1]); ctx.lineTo(head[0], head[1]); ctx.stroke();
        ctx.fillStyle = `rgba(${rgb},.95)`; ctx.beginPath(); ctx.arc(head[0], head[1], Math.max(1.1, unit * 0.028), 0, Math.PI * 2); ctx.fill();
      });
      if (!still && visible) raf = requestAnimationFrame(draw);
    };
    const start = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(draw); };
    const ro = new ResizeObserver(() => { resize(); start(); });
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
    ro.observe(canvas); io.observe(canvas);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);

  return (
    <div className="sim-stage" data-testid="light-path-simulation">
      <img src={`${process.env.PUBLIC_URL}/optical-setup-base.png`} alt="Schematic of the setup: LED source with Köhler illumination, polarizer, object, objective lens, beam-splitter cube, SLM at the Fourier plane displaying a phase mask, tube lens and camera" />
      <canvas ref={canvasRef} aria-hidden="true" data-testid="light-path-canvas" />
      <div className="sim-legend" data-testid="light-path-legend"><span className="sim-dot coral" />INCIDENT LIGHT<span className="sim-dot cyan" />AFTER THE SLM</div>
    </div>
  );
};
