import { useEffect, useRef } from "react";

// Logical drawing space: 100 x 87 units (same as the other project-card simulation).
const VW = 100, VH = 87;
const INK = "245,243,237", CYAN = "0,230,208", CORAL = "255,122,89", MUTED = "155,157,154";
// Mach-Zehnder layout
const LASER = [13, 65], BS1 = [24, 65], PM = [48, 65], BS2 = [48, 27], MIR = [24, 27], CAM = [48, 13];
const Y_FOCUS = 50, Y_MO2 = 39, X_MO1 = 36, DZ = 3.2;
const OBJ = [LASER, BS1, PM, BS2, CAM], REF = [LASER, BS1, MIR, BS2, CAM];
// Hologram panels: sample below, at and above the focal plane
const HW = 84, HH = 60, PXL = 66, PWD = 28, PHT = 20;
const PANELS = [{ z: -1, y: 6, label: "DEFOCUS −Δz" }, { z: 0, y: 32, label: "IN FOCUS" }, { z: 1, y: 58, label: "DEFOCUS +Δz" }];
const STEP = 2.6;
const smooth = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const pathLen = (p) => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
const pointAt = (p, d) => { for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d <= l || i === p.length - 1) { const t = Math.min(1, d / l); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; } d -= l; } return p[0]; };

// Object wave of an unstained cell (pure phase object, Gaussian phase bump of height PHI0).
// In focus its amplitude is uniform; a small defocus z turns phase curvature into amplitude
// modulation (transport of intensity): |O|^2 = 1 - c z ∇²φ, so the ring contrast flips sign with z.
const SIG = 11, PHI0 = 2.2, C_TIE = 26;
const field = Array.from({ length: HW * HH }, (_, i) => { const x = (i % HW) - HW / 2, y = Math.floor(i / HW) - HH / 2, r2 = x * x + y * y, g = Math.exp(-r2 / (2 * SIG * SIG)); return { phi: PHI0 * g, lap: PHI0 * g * (r2 / SIG ** 4 - 2 / SIG ** 2) }; });
const intensity = (z, i) => Math.max(0.05, 1 - C_TIE * z * field[i].lap);
// amplitude-modulation metric: spread of |O|^2 across the patch (what the fringes' envelope reveals)
const metric = (z) => { let m = 0, v = 0; for (let i = 0; i < field.length; i++) m += intensity(z, i); m /= field.length; for (let i = 0; i < field.length; i++) v += (intensity(z, i) - m) ** 2; return Math.sqrt(v / field.length); };
const AM = PANELS.map((p) => metric(p.z)), AM_MAX = Math.max(...AM);

export const AutofocusSim = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current, ctx = canvas.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const holo = PANELS.map(() => { const c = document.createElement("canvas"); c.width = HW; c.height = HH; return c; });
    const lenO = pathLen(OBJ), lenR = pathLen(REF), split = pathLen([LASER, BS1]);
    const photons = Array.from({ length: 46 }, (_, i) => ({ ref: i % 2 === 0, d: Math.random() * lenO, off: (Math.random() - 0.5) * 1.6 }));
    let s = 1, raf = 0, last = 0, time = 0, visible = true;
    const line = (pts, stroke, lw, dash) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0] * s, p[1] * s) : ctx.moveTo(p[0] * s, p[1] * s))); ctx.setLineDash(dash ? dash.map((d) => d * s) : []); ctx.strokeStyle = stroke; ctx.lineWidth = lw * s; ctx.lineCap = "butt"; ctx.stroke(); ctx.setLineDash([]); };
    const text = (str, x, y, color, size = 1.7, align = "left") => { ctx.font = `${size * s}px 'DM Mono', monospace`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(str, x * s, y * s); };
    const box = (x, y, w, h, fill, stroke) => { ctx.fillStyle = fill; ctx.fillRect(x * s, y * s, w * s, h * s); ctx.strokeStyle = stroke; ctx.lineWidth = 0.25 * s; ctx.strokeRect(x * s, y * s, w * s, h * s); };
    const cube = ([x, y], flip) => { box(x - 2.6, y - 2.6, 5.2, 5.2, `rgba(${CYAN},.1)`, `rgba(${INK},.7)`); line(flip ? [[x - 2.6, y - 2.6], [x + 2.6, y + 2.6]] : [[x - 2.6, y + 2.6], [x + 2.6, y - 2.6]], `rgba(${INK},.8)`, 0.25); };
    const lens = (x, y, vertical) => { ctx.beginPath(); ctx.ellipse(x * s, y * s, (vertical ? 0.8 : 2.8) * s, (vertical ? 2.8 : 0.8) * s, 0, 0, Math.PI * 2); ctx.fillStyle = `rgba(${CYAN},.14)`; ctx.fill(); ctx.strokeStyle = `rgba(${INK},.8)`; ctx.lineWidth = 0.25 * s; ctx.stroke(); };
    const resize = () => { const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; s = r.width / VW; canvas.width = r.width * dpr; canvas.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };

    const renderHolograms = () => PANELS.forEach((p, k) => {
      const g = holo[k].getContext("2d"), im = g.createImageData(HW, HH), d = im.data;
      for (let i = 0; i < HW * HH; i++) {
        const x = i % HW, y = Math.floor(i / HW), I = intensity(p.z, i), A = Math.sqrt(I);
        // hologram = |R + O|^2 with a tilted (off-axis) reference wave
        const v = Math.min(1, (1 + I + 2 * A * Math.cos(0.9 * x + 0.12 * y + field[i].phi + time * 0.7)) / 4.4);
        d[i * 4] = 245 * v; d[i * 4 + 1] = 243 * v; d[i * 4 + 2] = 237 * v; d[i * 4 + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    });

    const draw = (now) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0)); last = now; if (!still) time += dt;
      // the stage steps the sample through three planes: below focus, in focus, above focus
      const seq = [0, 1, 2, 1], n = Math.floor(time / STEP), f = smooth((time / STEP - n - 0.75) / 0.25);
      const cur = still ? 1 : seq[n % 4], nxt = still ? 1 : seq[(n + 1) % 4], zNow = PANELS[cur].z + (PANELS[nxt].z - PANELS[cur].z) * f;
      const active = f > 0.5 ? nxt : cur, ySample = Y_FOCUS + zNow * DZ;
      ctx.clearRect(0, 0, VW * s, VH * s);

      // beams
      line([LASER, BS1], `rgba(${CORAL},.28)`, 2.2);
      line([BS1, PM, BS2], `rgba(${CORAL},.28)`, 2.2);
      line([BS1, MIR, BS2], `rgba(${CYAN},.2)`, 2.2);
      line([BS2, CAM], `rgba(${CORAL},.22)`, 2.2); line([BS2, CAM], `rgba(${CYAN},.16)`, 2.2);
      ctx.globalCompositeOperation = "lighter";
      photons.forEach((p) => {
        const path = p.ref ? REF : OBJ, len = p.ref ? lenR : lenO;
        if (!still) { p.d += dt * 15; if (p.d > len) p.d -= len; }
        const [x, y] = pointAt(path, p.d), horiz = Math.abs(pointAt(path, Math.min(len, p.d + 0.5))[0] - x) > 0.1;
        const rgb = p.ref && p.d > split ? CYAN : CORAL;
        ctx.beginPath(); ctx.arc((x + (horiz ? 0 : p.off * 0.6)) * s, (y + (horiz ? p.off * 0.6 : 0)) * s, 0.4 * s, 0, Math.PI * 2); ctx.fillStyle = `rgba(${rgb},.95)`; ctx.fill();
      });
      ctx.globalCompositeOperation = "source-over";

      // components
      box(4, 62, 9, 6, "#1c2333", `rgba(${INK},.7)`); text("LASER", 8.5, 65, `rgba(${INK},.9)`, 1.6, "center");
      lens(17.5, 65, true);
      cube(BS1, false); cube(BS2, false);
      line([[MIR[0] - 2.6, MIR[1] + 2.6], [MIR[0] + 2.6, MIR[1] - 2.6]], `rgba(${INK},.95)`, 0.8);
      line([[PM[0] - 2.6, PM[1] + 2.6], [PM[0] + 2.6, PM[1] - 2.6]], `rgba(${INK},.95)`, 0.8);
      lens(X_MO1, BS2[1], true); lens(BS2[0], Y_MO2, false);
      box(CAM[0] - 4, CAM[1] - 4, 8, 4, "#1c2333", `rgba(${INK},.7)`);
      ctx.fillStyle = `rgba(${CYAN},1)`; ctx.fillRect((CAM[0] - 2.6) * s, (CAM[1] - 0.4) * s, 5.2 * s, 0.6 * s);
      // focal plane of the objective and the moving sample slide
      line([[40, Y_FOCUS], [56, Y_FOCUS]], `rgba(${CYAN},.9)`, 0.2, [0.9, 0.8]);
      line([[42, ySample], [54, ySample]], `rgba(${INK},.95)`, 0.7);
      [-3.4, 0, 3.4].forEach((dx) => { ctx.beginPath(); ctx.ellipse((48 + dx) * s, (ySample - 0.75) * s, 1.1 * s, 0.55 * s, 0, 0, Math.PI * 2); ctx.fillStyle = `rgba(${CORAL},.95)`; ctx.fill(); });

      const m = `rgba(${MUTED},1)`;
      text("BS 1", BS1[0], BS1[1] + 5, m, 1.6, "center"); text("BS 2", BS2[0] + 4, BS2[1] - 4, m, 1.6);
      text("MIRROR", MIR[0] - 4, MIR[1] - 3, m, 1.6, "right"); text("MIRROR", PM[0] + 4, PM[1] + 3, m, 1.6);
      text("MO 1", X_MO1, BS2[1] - 4.5, m, 1.6, "center"); text("MO 2", BS2[0] - 4.2, Y_MO2, m, 1.6, "right");
      text("CAMERA", CAM[0] - 5.5, CAM[1] - 2, m, 1.6, "right");
      text("REFERENCE ARM", MIR[0] - 2.5, 47, `rgba(${CYAN},1)`, 1.6, "right"); text("OBJECT ARM", 36, 68.6, `rgba(${CORAL},1)`, 1.6, "center");
      text("FOCUS", 57, Y_FOCUS, `rgba(${CYAN},1)`, 1.5); text("CELLS", 41, ySample, `rgba(${INK},.9)`, 1.5, "right");
      text("MACH–ZEHNDER DIGITAL HOLOGRAPHIC MICROSCOPE", 4, 76, m, 1.7);
      text("AM = AMPLITUDE MODULATION AROUND THE CELL", 4, 79.5, m, 1.7);

      // hologram patches
      renderHolograms();
      text("HOLOGRAM PLANE", PXL, 3, m, 1.7);
      ctx.imageSmoothingEnabled = true;
      PANELS.forEach((p, k) => {
        const on = k === active, best = k === 1;
        ctx.drawImage(holo[k], PXL * s, p.y * s, PWD * s, PHT * s);
        ctx.strokeStyle = on ? `rgba(${best ? CYAN : CORAL},1)` : `rgba(${INK},.25)`; ctx.lineWidth = (on ? 0.5 : 0.2) * s; ctx.strokeRect(PXL * s, p.y * s, PWD * s, PHT * s);
        text(p.label, PXL, p.y + PHT + 2.2, on ? `rgba(${INK},1)` : m, 1.6);
        ctx.fillStyle = `rgba(${INK},.14)`; ctx.fillRect((PXL + 13) * s, (p.y + PHT + 1.8) * s, 6.5 * s, 0.8 * s);
        ctx.fillStyle = `rgba(${best ? CYAN : CORAL},1)`; ctx.fillRect((PXL + 13) * s, (p.y + PHT + 1.8) * s, Math.max(0.3, 6.5 * AM[k] / AM_MAX) * s, 0.8 * s);
        text(`AM ${best ? "MIN" : AM[k].toFixed(2)}`, PXL + PWD, p.y + PHT + 2.2, best ? `rgba(${CYAN},1)` : m, 1.5, "right");
        if (on) line([[56.5, ySample], [PXL - 1, p.y + PHT / 2]], `rgba(${best ? CYAN : CORAL},.5)`, 0.2, [0.8, 0.8]);
      });
      if (!still && visible) raf = requestAnimationFrame(draw);
    };
    const start = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(draw); };
    const ro = new ResizeObserver(() => { resize(); start(); });
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
    ro.observe(canvas); io.observe(canvas);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);
  return <canvas ref={canvasRef} className="micro-sim" data-testid="autofocus-simulation" role="img" aria-label="Live simulation of a Mach-Zehnder digital holographic microscope: laser light splits into reference and object arms, passes the cells and recombines on the camera. Three hologram patches show strong amplitude modulation around the cell when it is below or above focus and minimal modulation in focus" />;
};
