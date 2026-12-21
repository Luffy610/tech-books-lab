/* ==========================================================================
   tech-books-lab · Shared Lightweight 2D/3D Canvas & SVG Animation Engine
   Zero external dependencies · Works on file:// & GitHub Pages subpaths
   ========================================================================== */
(function (global) {
  'use strict';

  const reducedMotion = !!(
    global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function hexToRgba(hex, alpha) {
    if (hex.startsWith('rgba') || hex.startsWith('rgb')) return hex;
    const clean = hex.replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean;
    const n = parseInt(full, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function shadeHex(hex, amt) {
    const clean = hex.replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean;
    const n = parseInt(full, 16);
    const r = clamp(((n >> 16) & 255) + amt, 0, 255);
    const g = clamp(((n >> 8) & 255) + amt, 0, 255);
    const b = clamp((n & 255) + amt, 0, 255);
    return `rgb(${r},${g},${b})`;
  }

  /* ------------------------------------------------------------------------
     Visibility-aware Animation Loop (pauses offscreen & on hidden tabs)
     ------------------------------------------------------------------------ */
  function mountLoop(el, tickFn) {
    let rafId = null;
    let lastTs = 0;
    let elapsed = 0;
    let inView = true;
    let stopped = false;

    function frame(ts) {
      if (stopped) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;
      elapsed += reducedMotion ? 0 : dt;
      tickFn(elapsed, dt);
      if (inView && !document.hidden) {
        rafId = requestAnimationFrame(frame);
      } else {
        rafId = null;
      }
    }

    function ensureRunning() {
      if (stopped || rafId !== null || document.hidden || !inView) return;
      lastTs = 0;
      rafId = requestAnimationFrame(frame);
    }

    if ('IntersectionObserver' in global) {
      const io = new IntersectionObserver((entries) => {
        inView = entries.some(e => e.isIntersecting);
        if (inView) {
          ensureRunning();
        } else if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      }, { threshold: 0.05 });
      io.observe(el);
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && inView) ensureRunning();
    });

    // Always draw first frame immediately even if reducedMotion is on
    tickFn(0, 0);
    if (!reducedMotion) {
      ensureRunning();
    }

    return {
      nudge() {
        tickFn(elapsed, 0);
        if (!reducedMotion) ensureRunning();
      },
      destroy() {
        stopped = true;
        if (rafId !== null) cancelAnimationFrame(rafId);
      }
    };
  }

  /* ------------------------------------------------------------------------
     True 3D Perspective Orbit Canvas Engine (Painter's Algorithm + Hit Map)
     ------------------------------------------------------------------------ */
  function createScene3D(canvas, options) {
    const opts = Object.assign({
      yaw: -0.58,
      pitch: 0.42,
      zoom: 1,
      fov: 760,
      camDist: 560,
      autoRotate: 0.08,
      minPitch: 0.08,
      maxPitch: 1.25,
      onClickHit: null,
      onHoverHit: null
    }, options || {});

    const ctx = canvas.getContext('2d');
    const state = {
      yaw: opts.yaw,
      pitch: opts.pitch,
      targetYaw: opts.yaw,
      targetPitch: opts.pitch,
      zoom: opts.zoom,
      targetZoom: opts.zoom,
      dragging: false,
      movedDist: 0,
      lastX: 0,
      lastY: 0,
      pointerX: -999,
      pointerY: -999,
      hoveredId: null,
      width: 800,
      height: 410,
      dpr: 1,
      paused: false
    };

    const drawQueue = [];
    const hitTargets = [];
    const baseYaw = opts.yaw;
    const basePitch = opts.pitch;
    const baseZoom = opts.zoom;

    function resize() {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const w = Math.max(300, Math.round(rect.width));
      const h = Math.max(240, Math.round(rect.height));
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      state.width = w;
      state.height = h;
      state.dpr = dpr;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    }

    resize();
    if ('ResizeObserver' in global && canvas.parentElement) {
      new ResizeObserver(resize).observe(canvas.parentElement);
    } else {
      global.addEventListener('resize', resize);
    }

    // Pointer controls (orbit + click-to-inspect)
    canvas.addEventListener('pointerdown', (e) => {
      state.dragging = true;
      state.movedDist = 0;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      state.pointerX = e.clientX - rect.left;
      state.pointerY = e.clientY - rect.top;

      if (state.dragging) {
        const dx = e.clientX - state.lastX;
        const dy = e.clientY - state.lastY;
        state.movedDist += Math.hypot(dx, dy);
        state.lastX = e.clientX;
        state.lastY = e.clientY;
        state.targetYaw += dx * 0.0075;
        state.targetPitch = clamp(state.targetPitch + dy * 0.006, opts.minPitch, opts.maxPitch);
      } else if (opts.onHoverHit) {
        const hit = findHit(state.pointerX, state.pointerY);
        const nextId = hit ? hit.id : null;
        if (nextId !== state.hoveredId) {
          state.hoveredId = nextId;
          canvas.style.cursor = nextId ? 'pointer' : 'grab';
          opts.onHoverHit(hit);
        }
      }
    });

    function endDrag(e) {
      if (!state.dragging) return;
      state.dragging = false;
      if (state.movedDist < 6 && opts.onClickHit) {
        const rect = canvas.getBoundingClientRect();
        const hit = findHit(e.clientX - rect.left, e.clientY - rect.top);
        if (hit) opts.onClickHit(hit);
      }
    }

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('pointerleave', () => {
      state.hoveredId = null;
      if (opts.onHoverHit) opts.onHoverHit(null);
    });

    canvas.addEventListener('dblclick', () => resetCamera());

    function resetCamera() {
      state.targetYaw = baseYaw;
      state.targetPitch = basePitch;
      state.targetZoom = baseZoom;
    }

    function zoomBy(factor) {
      state.targetZoom = clamp(state.targetZoom * factor, 0.65, 1.55);
    }

    function setPaused(val) {
      state.paused = !!val;
    }

    function findHit(px, py) {
      for (let i = hitTargets.length - 1; i >= 0; i--) {
        const h = hitTargets[i];
        const dist = Math.hypot(px - h.x, py - h.y);
        if (dist <= h.r) return h;
      }
      return null;
    }

    function project(x, y, z) {
      const cy = Math.cos(state.yaw);
      const sy = Math.sin(state.yaw);
      const cp = Math.cos(state.pitch);
      const sp = Math.sin(state.pitch);

      // Rotate around Y axis (yaw)
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      // Rotate around X axis (pitch)
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;

      const dist = opts.camDist / state.zoom;
      const denom = Math.max(80, dist + z2);
      const scale = opts.fov / denom * (Math.min(state.width / 780, 1.15));

      return {
        sx: state.width * 0.5 + x1 * scale,
        sy: state.height * 0.52 - y2 * scale,
        depth: z2,
        scale
      };
    }

    function beginFrame(dt) {
      if (!state.dragging && !state.paused && opts.autoRotate) {
        state.targetYaw += opts.autoRotate * dt;
      }
      const ease = dt > 0 ? clamp(dt * 9, 0.08, 0.35) : 1;
      state.yaw = lerp(state.yaw, state.targetYaw, ease);
      state.pitch = lerp(state.pitch, state.targetPitch, ease);
      state.zoom = lerp(state.zoom, state.targetZoom, ease);

      drawQueue.length = 0;
      hitTargets.length = 0;

      ctx.save();
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      ctx.clearRect(0, 0, state.width, state.height);

      // Subtle atmospheric spotlight behind scene
      const grad = ctx.createRadialGradient(
        state.width * 0.5, state.height * 0.45, 20,
        state.width * 0.5, state.height * 0.5, state.width * 0.58
      );
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.11)');
      grad.addColorStop(0.55, 'rgba(79, 70, 229, 0.04)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, state.width, state.height);
    }

    function endFrame() {
      drawQueue.sort((a, b) => b.depth - a.depth);
      for (let i = 0; i < drawQueue.length; i++) {
        drawQueue[i].draw(ctx);
      }
      ctx.restore();
    }

    function enqueue(depth, draw) {
      drawQueue.push({ depth, draw });
    }

    function drawFloorGrid(size, step, y, color) {
      const col = color || 'rgba(56, 189, 248, 0.10)';
      enqueue(9999, (c) => {
        c.save();
        c.strokeStyle = col;
        c.lineWidth = 1;
        for (let i = -size; i <= size; i += step) {
          const a = project(i, y, -size);
          const b = project(i, y, size);
          c.beginPath();
          c.moveTo(a.sx, a.sy);
          c.lineTo(b.sx, b.sy);
          c.stroke();

          const d = project(-size, y, i);
          const e = project(size, y, i);
          c.beginPath();
          c.moveTo(d.sx, d.sy);
          c.lineTo(e.sx, e.sy);
          c.stroke();
        }
        c.restore();
      });
    }

    function drawSlab(cx, cy, cz, w, h, d, baseHex, options) {
      const o = Object.assign({
        alpha: 0.14,
        borderAlpha: 0.48,
        dash: null,
        label: null,
        labelColor: '#bae6fd',
        depthBias: 0
      }, options || {});
      const hw = w / 2, hh = h / 2, hd = d / 2;
      const pts = [
        project(cx - hw, cy + hh, cz - hd),
        project(cx + hw, cy + hh, cz - hd),
        project(cx + hw, cy + hh, cz + hd),
        project(cx - hw, cy + hh, cz + hd)
      ];
      const avgDepth = (pts[0].depth + pts[1].depth + pts[2].depth + pts[3].depth) / 4 + o.depthBias;
      enqueue(avgDepth, (c) => {
        c.save();
        c.beginPath();
        c.moveTo(pts[0].sx, pts[0].sy);
        for (let i = 1; i < 4; i++) c.lineTo(pts[i].sx, pts[i].sy);
        c.closePath();
        c.fillStyle = hexToRgba(baseHex, o.alpha);
        c.fill();
        if (o.dash) c.setLineDash(o.dash);
        c.strokeStyle = hexToRgba(baseHex, o.borderAlpha);
        c.lineWidth = 1.4;
        c.stroke();
        c.setLineDash([]);
        if (o.label) {
          const lp = project(cx - hw + 10, cy + hh + 2, cz - hd + 14);
          c.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
          c.fillStyle = o.labelColor;
          c.textAlign = 'left';
          c.textBaseline = 'middle';
          c.fillText(o.label, lp.sx, lp.sy);
        }
        c.restore();
      });
    }

    function drawBox(cx, cy, cz, w, h, d, baseHex, options) {
      const o = Object.assign({
        alpha: 0.88,
        edgeHex: '#e0f2fe',
        edgeAlpha: 0.55,
        glow: false,
        hitId: null,
        hitMeta: null,
        label: null,
        labelOffsetY: 16
      }, options || {});

      const hw = w / 2, hh = h / 2, hd = d / 2;
      const v = [
        project(cx - hw, cy - hh, cz - hd), // 0
        project(cx + hw, cy - hh, cz - hd), // 1
        project(cx + hw, cy + hh, cz - hd), // 2
        project(cx - hw, cy + hh, cz - hd), // 3
        project(cx - hw, cy - hh, cz + hd), // 4
        project(cx + hw, cy - hh, cz + hd), // 5
        project(cx + hw, cy + hh, cz + hd), // 6
        project(cx - hw, cy + hh, cz + hd)  // 7
      ];

      const faces = [
        { idx: [3, 2, 6, 7], shade: 36 },   // top
        { idx: [0, 1, 5, 4], shade: -46 },  // bottom
        { idx: [4, 5, 6, 7], shade: 12 },   // front
        { idx: [0, 1, 2, 3], shade: -20 },  // back
        { idx: [1, 5, 6, 2], shade: -8 },   // right
        { idx: [0, 4, 7, 3], shade: -28 }   // left
      ];

      faces.forEach((f) => {
        const p = f.idx.map(i => v[i]);
        const depth = (p[0].depth + p[1].depth + p[2].depth + p[3].depth) / 4;
        enqueue(depth, (c) => {
          c.save();
          if (o.glow) {
            c.shadowColor = baseHex;
            c.shadowBlur = 14;
          }
          c.beginPath();
          c.moveTo(p[0].sx, p[0].sy);
          c.lineTo(p[1].sx, p[1].sy);
          c.lineTo(p[2].sx, p[2].sy);
          c.lineTo(p[3].sx, p[3].sy);
          c.closePath();
          const shaded = shadeHex(baseHex, f.shade);
          c.fillStyle = shaded.replace('rgb(', 'rgba(').replace(')', `,${o.alpha})`);
          c.fill();
          c.shadowBlur = 0;
          c.strokeStyle = hexToRgba(o.edgeHex, o.edgeAlpha);
          c.lineWidth = 1.1;
          c.stroke();
          c.restore();
        });
      });

      const center = project(cx, cy, cz);
      if (o.hitId) {
        hitTargets.push({
          id: o.hitId,
          meta: o.hitMeta,
          x: center.sx,
          y: center.sy,
          r: Math.max(20, Math.max(w, h, d) * center.scale * 0.58)
        });
      }
      if (o.label) {
        drawLabel(cx, cy + hh + o.labelOffsetY, cz, o.label, {
          color: '#f8fafc',
          borderHex: baseHex
        });
      }
    }

    function drawCylinder(cx, cy, cz, r, h, baseHex, options) {
      const o = Object.assign({ alpha: 0.88, segs: 16, label: null }, options || {});
      const topY = cy + h / 2;
      const botY = cy - h / 2;
      const center = project(cx, cy, cz);
      const topC = project(cx, topY, cz);
      const botC = project(cx, botY, cz);

      enqueue(center.depth, (c) => {
        const topPts = [];
        const botPts = [];
        for (let i = 0; i < o.segs; i++) {
          const ang = (i / o.segs) * Math.PI * 2;
          topPts.push(project(cx + Math.cos(ang) * r, topY, cz + Math.sin(ang) * r));
          botPts.push(project(cx + Math.cos(ang) * r, botY, cz + Math.sin(ang) * r));
        }

        // Body silhouette using min/max screen x
        let minX = Infinity, maxX = -Infinity, minIdx = 0, maxIdx = 0;
        for (let i = 0; i < o.segs; i++) {
          if (topPts[i].sx < minX) { minX = topPts[i].sx; minIdx = i; }
          if (topPts[i].sx > maxX) { maxX = topPts[i].sx; maxIdx = i; }
        }

        c.save();
        const grad = c.createLinearGradient(minX, 0, maxX, 0);
        grad.addColorStop(0, shadeHex(baseHex, -42));
        grad.addColorStop(0.35, shadeHex(baseHex, 20));
        grad.addColorStop(0.7, baseHex);
        grad.addColorStop(1, shadeHex(baseHex, -35));

        c.globalAlpha = o.alpha;
        c.fillStyle = grad;
        c.beginPath();
        c.moveTo(botPts[0].sx, botPts[0].sy);
        for (let i = 1; i < o.segs; i++) c.lineTo(botPts[i].sx, botPts[i].sy);
        c.closePath();
        c.fill();

        // Side fill rect
        c.beginPath();
        c.moveTo(topPts[minIdx].sx, topPts[minIdx].sy);
        c.lineTo(botPts[minIdx].sx, botPts[minIdx].sy);
        c.lineTo(botPts[maxIdx].sx, botPts[maxIdx].sy);
        c.lineTo(topPts[maxIdx].sx, topPts[maxIdx].sy);
        c.closePath();
        c.fill();

        // Top lid
        c.fillStyle = shadeHex(baseHex, 42);
        c.beginPath();
        c.moveTo(topPts[0].sx, topPts[0].sy);
        for (let i = 1; i < o.segs; i++) c.lineTo(topPts[i].sx, topPts[i].sy);
        c.closePath();
        c.fill();
        c.strokeStyle = hexToRgba('#e0f2fe', 0.55);
        c.lineWidth = 1.1;
        c.stroke();

        // Subtle bucket rings
        c.strokeStyle = hexToRgba('#050811', 0.3);
        c.beginPath();
        c.ellipse((minX + maxX) / 2, (topC.sy + botC.sy) / 2, (maxX - minX) / 2, Math.abs(topC.sy - topPts[0].sy) * 0.9 + 2, 0, 0, Math.PI);
        c.stroke();
        c.restore();
      });

      if (o.label) {
        drawLabel(cx, topY + 18, cz, o.label, { borderHex: baseHex });
      }
    }

    function drawSphere(x, y, z, r, baseHex, options) {
      const o = Object.assign({
        alpha: 0.96,
        glow: 16,
        pulse: 0,
        hitId: null,
        hitMeta: null,
        ringColor: null,
        label: null,
        labelDy: 14
      }, options || {});
      const p = project(x, y, z);
      const rad = Math.max(3, r * p.scale * (1 + o.pulse));
      enqueue(p.depth - 2, (c) => {
        c.save();
        if (o.ringColor) {
          c.strokeStyle = hexToRgba(o.ringColor, 0.85);
          c.lineWidth = 2;
          c.beginPath();
          c.arc(p.sx, p.sy, rad + 5, 0, Math.PI * 2);
          c.stroke();
        }
        if (o.glow) {
          c.shadowColor = baseHex;
          c.shadowBlur = o.glow;
        }
        const g = c.createRadialGradient(p.sx - rad * 0.32, p.sy - rad * 0.32, rad * 0.12, p.sx, p.sy, rad);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.28, shadeHex(baseHex, 45));
        g.addColorStop(0.75, baseHex);
        g.addColorStop(1, shadeHex(baseHex, -55));
        c.globalAlpha = o.alpha;
        c.fillStyle = g;
        c.beginPath();
        c.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
        c.fill();
        c.restore();
      });
      if (o.hitId) {
        hitTargets.push({ id: o.hitId, meta: o.hitMeta, x: p.sx, y: p.sy, r: Math.max(15, rad + 6) });
      }
      if (o.label) {
        drawLabel(x, y + o.labelDy, z, o.label, { borderHex: baseHex, fontSize: 10 });
      }
    }

    function drawRing3D(cx, cy, cz, r, color, width, alpha, dashOffset) {
      const segs = 36;
      const center = project(cx, cy, cz);
      enqueue(center.depth + 1, (c) => {
        c.save();
        c.strokeStyle = hexToRgba(color, alpha == null ? 0.7 : alpha);
        c.lineWidth = width || 2;
        if (dashOffset != null) {
          c.setLineDash([6, 5]);
          c.lineDashOffset = dashOffset;
        }
        c.beginPath();
        for (let i = 0; i <= segs; i++) {
          const ang = (i / segs) * Math.PI * 2;
          const pt = project(cx + Math.cos(ang) * r, cy, cz + Math.sin(ang) * r);
          if (i === 0) c.moveTo(pt.sx, pt.sy);
          else c.lineTo(pt.sx, pt.sy);
        }
        c.stroke();
        c.restore();
      });
    }

    function drawLine3D(p1, p2, color, width, dash, alpha) {
      const a = project(p1[0], p1[1], p1[2]);
      const b = project(p2[0], p2[1], p2[2]);
      const depth = (a.depth + b.depth) / 2;
      enqueue(depth + 2, (c) => {
        c.save();
        c.strokeStyle = hexToRgba(color, alpha == null ? 0.6 : alpha);
        c.lineWidth = width || 1.4;
        if (dash) c.setLineDash(dash);
        c.beginPath();
        c.moveTo(a.sx, a.sy);
        c.lineTo(b.sx, b.sy);
        c.stroke();
        c.restore();
      });
    }

    function evalArc(p1, p2, arcH, t) {
      const mx = lerp(p1[0], p2[0], t);
      const mz = lerp(p1[2], p2[2], t);
      const my = lerp(p1[1], p2[1], t) + Math.sin(t * Math.PI) * arcH;
      return [mx, my, mz];
    }

    function drawArc3D(p1, p2, arcH, color, width, dash, alpha) {
      const steps = 18;
      const mid = evalArc(p1, p2, arcH, 0.5);
      const pm = project(mid[0], mid[1], mid[2]);
      enqueue(pm.depth + 3, (c) => {
        c.save();
        c.strokeStyle = hexToRgba(color, alpha == null ? 0.55 : alpha);
        c.lineWidth = width || 1.5;
        if (dash) c.setLineDash(dash);
        c.beginPath();
        for (let i = 0; i <= steps; i++) {
          const pos = evalArc(p1, p2, arcH, i / steps);
          const pr = project(pos[0], pos[1], pos[2]);
          if (i === 0) c.moveTo(pr.sx, pr.sy);
          else c.lineTo(pr.sx, pr.sy);
        }
        c.stroke();
        c.restore();
      });
    }

    function drawPacketArc(p1, p2, arcH, t, color, r) {
      const u = ((t % 1) + 1) % 1;
      const tailCount = 4;
      for (let i = tailCount; i >= 0; i--) {
        const ut = clamp(u - i * 0.038, 0, 1);
        const pos = evalArc(p1, p2, arcH, ut);
        const pr = project(pos[0], pos[1], pos[2]);
        const frac = 1 - i / (tailCount + 1);
        const rad = (r || 4.2) * (0.45 + frac * 0.65) * pr.scale;
        enqueue(pr.depth - 6, (c) => {
          c.save();
          if (i === 0) {
            c.shadowColor = color;
            c.shadowBlur = 14;
          }
          c.fillStyle = i === 0 ? '#ffffff' : hexToRgba(color, frac * 0.85);
          c.beginPath();
          c.arc(pr.sx, pr.sy, Math.max(1.8, rad), 0, Math.PI * 2);
          c.fill();
          c.restore();
        });
      }
    }

    function drawLabel(x, y, z, text, options) {
      const o = Object.assign({
        color: '#f8fafc',
        bg: 'rgba(6, 11, 24, 0.82)',
        borderHex: '#38bdf8',
        fontSize: 10.5,
        dy: 0
      }, options || {});
      const p = project(x, y, z);
      enqueue(p.depth - 1000, (c) => {
        c.save();
        c.font = `700 ${o.fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        const lines = String(text).split('\n');
        const maxW = Math.max(...lines.map(l => c.measureText(l).width));
        const lh = o.fontSize + 3;
        const padX = 7;
        const padY = 4;
        const bw = maxW + padX * 2;
        const bh = lines.length * lh + padY * 2 - 2;
        const bx = p.sx - bw / 2;
        const by = p.sy - bh / 2 + o.dy;

        c.fillStyle = o.bg;
        c.strokeStyle = hexToRgba(o.borderHex, 0.52);
        c.lineWidth = 1;
        c.beginPath();
        roundRectPath(c, bx, by, bw, bh, 6);
        c.fill();
        c.stroke();

        c.fillStyle = o.color;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        lines.forEach((line, idx) => {
          c.fillText(line, p.sx, by + padY + lh * (idx + 0.5) - 1);
        });
        c.restore();
      });
    }

    return {
      state,
      project,
      beginFrame,
      endFrame,
      resetCamera,
      zoomBy,
      setPaused,
      drawFloorGrid,
      drawSlab,
      drawBox,
      drawCylinder,
      drawSphere,
      drawRing3D,
      drawLine3D,
      drawArc3D,
      drawPacketArc,
      drawLabel
    };
  }

  function roundRectPath(c, x, y, w, h, r) {
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  /* ------------------------------------------------------------------------
     SVG Path Particle Animator Helper
     ------------------------------------------------------------------------ */
  function placePacketOnPath(circleEl, pathEl, t) {
    if (!circleEl || !pathEl || !pathEl.getTotalLength) return;
    const len = pathEl.getTotalLength();
    const u = ((t % 1) + 1) % 1;
    const pt = pathEl.getPointAtLength(u * len);
    circleEl.setAttribute('cx', pt.x.toFixed(1));
    circleEl.setAttribute('cy', pt.y.toFixed(1));
  }

  global.OSDiagrams = {
    reducedMotion,
    clamp,
    lerp,
    hexToRgba,
    mountLoop,
    createScene3D,
    placePacketOnPath
  };
})(window);
