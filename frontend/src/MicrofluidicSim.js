import { useEffect, useRef } from "react";

// Logical drawing space: 100 x 87 units (matches the 1.15 aspect ratio of the project image).
const VW = 100, VH = 87;
const INK = "245,243,237", CYAN = "0,230,208", CORAL = "255,122,89", MUTED = "155,157,154";
// Chip drawn in an oblique view: u along its length, v across its width, z up.
const O = [15, 15], L = [60, 13], Wd = [-9, 11], T = 4.5;
const iso = (u, v, z = 1) => [O[0] + u * L[0] + v * Wd[0], O[1] + u * L[1] + v * Wd[1] + (1 - z) * T];
const IN = iso(0.13, 0.5), OUT = iso(0.87, 0.5);
const CHIP_PATH = [[IN[0] + 32, -4], [IN[0] + 6, IN[1] - 8], IN, OUT, [OUT[0] + 3, OUT[1] - 10], [OUT[0] + 12, -4]];
// Magnified channel panel
const PX = 7, PY = 49, PW = 86, PH = 27, MID = PY + PH / 2, HALF = PH / 2 - 2.5;
const FOV = [0.66, 0.86];
const smooth = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const envelope = (x) => 1 - 0.9 * smooth((x - 0.1) / 0.36);   // sample stream narrows as the sheath flow squeezes it
const along = (pts, t) => { const n = pts.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; };
const newCell = (x = 0) => ({ x, y0: (Math.random() * 2 - 1) * 0.42, rbc: Math.random() < 0.65, r: 1.05 + Math.random() * 0.25, counted: false });

export const MicrofluidicSim = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current, ctx = canvas.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cells = Array.from({ length: 16 }, (_, i) => newCell(i / 16));
    const dots = Array.from({ length: 14 }, (_, i) => i / 14);
    const count = { rbc: 0, bead: 0 };
    let s = 1, raf = 0, last = 0, visible = true, time = 0;
    const P = ([x, y]) => [x * s, y * s];
    const poly = (pts, fill, stroke, lw = 0.25) => { ctx.beginPath(); pts.forEach((p, i) => { const [x, y] = P(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw * s; ctx.stroke(); } };
    const line = (pts, stroke, lw, dash) => { ctx.beginPath(); pts.forEach((p, i) => { const [x, y] = P(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.setLineDash(dash ? dash.map((d) => d * s) : []); ctx.strokeStyle = stroke; ctx.lineWidth = lw * s; ctx.stroke(); ctx.setLineDash([]); };
    const text = (str, x, y, color, size = 1.9, align = "left") => { ctx.font = `${size * s}px 'DM Mono', monospace`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(str, x * s, y * s); };
    const port = (c) => { ctx.beginPath(); ctx.ellipse(c[0] * s, c[1] * s, 3.4 * s, 1.9 * s, 0.2, 0, Math.PI * 2); ctx.fillStyle = "rgba(9,11,15,.9)"; ctx.fill(); ctx.strokeStyle = `rgba(${INK},.8)`; ctx.lineWidth = 0.3 * s; ctx.stroke(); };
    const resize = () => { const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; s = r.width / VW; canvas.width = r.width * dpr; canvas.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const cellY = (c) => MID + c.y0 * envelope(c.x) * HALF * 2;

    const drawChip = () => {
      poly([iso(0, 1), iso(1, 1), iso(1, 1, 0), iso(0, 1, 0)], `rgba(${CYAN},.05)`, `rgba(${INK},.35)`);
      poly([iso(1, 0), iso(1, 1), iso(1, 1, 0), iso(1, 0, 0)], `rgba(${CYAN},.09)`, `rgba(${INK},.35)`);
      poly([iso(0, 0), iso(1, 0), iso(1, 1), iso(0, 1)], `rgba(${CYAN},.07)`, `rgba(${INK},.6)`, 0.3);
      line([IN, OUT], `rgba(${CYAN},.22)`, 1.5);
      line([IN, OUT], `rgba(${CYAN},.9)`, 0.25);
      line(CHIP_PATH.slice(0, 3), `rgba(${INK},.5)`, 0.9); line(CHIP_PATH.slice(3), `rgba(${INK},.5)`, 0.9);
      dots.forEach((t) => { const [x, y] = P(along(CHIP_PATH, t)); ctx.beginPath(); ctx.arc(x, y, 0.42 * s, 0, Math.PI * 2); ctx.fillStyle = `rgba(${CORAL},.95)`; ctx.fill(); });
      port(IN); port(OUT);
      text("INLET", IN[0] - 4, IN[1] - 5, `rgba(${MUTED},1)`, 1.8, "right");
      text("OUTLET", OUT[0] + 9, OUT[1] - 6, `rgba(${MUTED},1)`, 1.8);
      text("MICROFLUIDIC CHIP", iso(0, 1, 0)[0], iso(0, 1, 0)[1] + 3.2, `rgba(${MUTED},1)`, 1.8);
      const m = iso(0.5, 0.5);
      line([[m[0] - 3, m[1]], [PX, PY]], `rgba(${INK},.25)`, 0.2, [0.8, 0.8]);
      line([[m[0] + 3, m[1] + 1.2], [PX + PW, PY]], `rgba(${INK},.25)`, 0.2, [0.8, 0.8]);
      ctx.beginPath(); ctx.ellipse(m[0] * s, (m[1] + 0.6) * s, 3.2 * s, 1.5 * s, 0.2, 0, Math.PI * 2); ctx.strokeStyle = `rgba(${INK},.7)`; ctx.lineWidth = 0.25 * s; ctx.stroke();
    };

    const drawChannel = () => {
      poly([[PX, PY], [PX + PW, PY], [PX + PW, PY + PH], [PX, PY + PH]], "rgba(0,0,0,.55)", `rgba(${INK},.25)`, 0.2);
      line([[PX, MID - HALF], [PX + PW, MID - HALF]], `rgba(${INK},.6)`, 0.3); line([[PX, MID + HALF], [PX + PW, MID + HALF]], `rgba(${INK},.6)`, 0.3);
      const edge = (sign) => Array.from({ length: 41 }, (_, i) => [PX + (i / 40) * PW, MID + sign * 0.46 * envelope(i / 40) * HALF * 2]);
      poly([...edge(-1), ...edge(1).reverse()], `rgba(${CORAL},.16)`);
      // sheath-flow streamlines, bending in as they squeeze the sample stream
      [0.2, 0.45, 0.72].forEach((k) => [-1, 1].forEach((sign) => {
        const pts = Array.from({ length: 41 }, (_, i) => { const e = 0.46 * envelope(i / 40); return [PX + (i / 40) * PW, MID + sign * (e + (0.5 - e) * (1 - k * 0.95)) * HALF * 2]; });
        ctx.lineDashOffset = -time * 9 * s; line(pts, `rgba(${CYAN},.45)`, 0.22, [1.6, 1.6]); ctx.lineDashOffset = 0;
      }));
      const fx = PX + FOV[0] * PW, fw = (FOV[1] - FOV[0]) * PW;
      ctx.setLineDash([1 * s, 0.8 * s]); ctx.strokeStyle = `rgba(${CYAN},.9)`; ctx.lineWidth = 0.25 * s; ctx.strokeRect(fx * s, (MID - HALF + 1.5) * s, fw * s, (HALF * 2 - 3) * s); ctx.setLineDash([]);
      cells.forEach((c) => {
        const x = (PX + c.x * PW) * s, y = cellY(c) * s, inFov = c.x > FOV[0] && c.x < FOV[1], rgb = c.rbc ? CORAL : INK;
        if (inFov) { const g = ctx.createRadialGradient(x, y, 0, x, y, c.r * 3 * s); g.addColorStop(0, `rgba(${rgb},.5)`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x - c.r * 3 * s, y - c.r * 3 * s, c.r * 6 * s, c.r * 6 * s); }
        ctx.beginPath(); ctx.arc(x, y, c.r * s, 0, Math.PI * 2); ctx.fillStyle = `rgba(${rgb},${c.rbc ? 0.85 : 0.95})`; ctx.fill();
        if (c.rbc) { ctx.beginPath(); ctx.arc(x, y, c.r * 0.45 * s, 0, Math.PI * 2); ctx.fillStyle = "rgba(120,40,25,.55)"; ctx.fill(); }
      });
      text("SHEATH FLOW", PX + 2, MID - HALF + 2.2, `rgba(${CYAN},1)`, 1.7);
      text("SHEATH FLOW", PX + 2, MID + HALF - 2.2, `rgba(${CYAN},1)`, 1.7);
      ctx.fillStyle = "rgba(9,11,15,.8)"; ctx.fillRect((PX + 1.2) * s, (MID - 1.5) * s, 8.4 * s, 3 * s);
      text("SAMPLE", PX + 2, MID, `rgba(${CORAL},1)`, 1.7);
      text("SINGLE-FILE STREAM", PX + 0.52 * PW, MID - 4, `rgba(${INK},.9)`, 1.7, "center");
      text("DHM FIELD OF VIEW", fx + fw / 2, PY - 2, `rgba(${CYAN},1)`, 1.7, "center");
      text("HYDRODYNAMIC FOCUSING / MICROCHANNEL VIEW", PX, PY + PH + 3, `rgba(${MUTED},1)`, 1.8);
      // legend + live counter
      const ly = PY + PH + 7.5;
      ctx.beginPath(); ctx.arc((PX + 1) * s, ly * s, 1 * s, 0, Math.PI * 2); ctx.fillStyle = `rgba(${CORAL},.9)`; ctx.fill();
      text(`RBC  ${String(count.rbc).padStart(3, "0")}`, PX + 3.5, ly, `rgba(${INK},.9)`, 1.8);
      ctx.beginPath(); ctx.arc((PX + 24) * s, ly * s, 1 * s, 0, Math.PI * 2); ctx.fillStyle = `rgba(${INK},.95)`; ctx.fill();
      text(`PS BEAD  ${String(count.bead).padStart(3, "0")}`, PX + 26.5, ly, `rgba(${INK},.9)`, 1.8);
    };

    const draw = (now) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0)); last = now; time += dt;
      if (!still) {
        cells.forEach((c, i) => { c.x += dt * 0.085 * (1 + 0.9 * (1 - envelope(c.x))); if (!c.counted && c.x > FOV[1]) { c.counted = true; c.rbc ? count.rbc++ : count.bead++; } if (c.x > 1) cells[i] = newCell(); });
        dots.forEach((t, i) => { dots[i] = (t + dt * 0.07) % 1; });
      }
      ctx.clearRect(0, 0, VW * s, VH * s);
      drawChip(); drawChannel();
      if (!still && visible) raf = requestAnimationFrame(draw);
    };
    const start = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(draw); };
    const ro = new ResizeObserver(() => { resize(); start(); });
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
    ro.observe(canvas); io.observe(canvas);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);
  return <canvas ref={canvasRef} className="micro-sim" data-testid="microfluidic-simulation" role="img" aria-label="Live simulation of a microfluidic chip: cells enter through the inlet, are squeezed into a single-file stream by sheath flow, pass the holographic microscope field of view and are counted as red blood cells or polystyrene beads" />;
};
