var MkDisasterFieldBundle = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/mediakit/disasterFieldBundle.ts
  var disasterFieldBundle_exports = {};
  __export(disasterFieldBundle_exports, {
    mountMkDisasterFields: () => mountMkDisasterFields
  });

  // src/utils/disasterCanvasRenderer.ts
  function rand(min, max) {
    return min + Math.random() * (max - min);
  }
  function counts(type, reduced, lite, shopCard = false) {
    if (reduced) {
      return { blizzard: 45, storm: 55, sandstorm: 50, tornado: 55 }[type] ?? 40;
    }
    if (shopCard) {
      return { blizzard: 90, storm: 110, sandstorm: 105, tornado: 95 }[type] ?? 80;
    }
    if (lite) {
      return { blizzard: 45, storm: 55, sandstorm: 50, tornado: 55 }[type] ?? 40;
    }
    return { blizzard: 110, storm: 130, sandstorm: 120, tornado: 100 }[type] ?? 80;
  }
  function createDisasterCanvasState(type, w, h, reduced, lite, shopCard = false) {
    const n = counts(type, reduced, lite, shopCard);
    const particles = [];
    for (let i = 0; i < n; i++) {
      if (type === "blizzard") {
        const layer = Math.random() < 0.25 ? 0 : Math.random() < 0.55 ? 1 : 2;
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.35) * (layer === 0 ? 0.35 : layer === 1 ? 0.7 : 1.2),
          vy: rand(0.4, 1.8) * (layer === 2 ? 1.4 : layer === 1 ? 1 : 0.6),
          size: rand(layer === 0 ? 2.5 : 0.8, layer === 0 ? 4.5 : 2.8),
          alpha: rand(0.25, layer === 0 ? 0.85 : 0.55),
          layer,
          phase: Math.random() * Math.PI * 2
        });
      } else if (type === "storm") {
        const layer = Math.random() < 0.2 ? 0 : Math.random() < 0.5 ? 1 : 2;
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h * 0.95,
          vx: -(1.2 + layer * 1.1 + Math.random() * 2.5),
          vy: rand(9, 18) + layer * 4,
          size: layer === 0 ? rand(1, 1.8) : rand(0.4, 1.1),
          alpha: rand(0.12, layer === 0 ? 0.55 : 0.35),
          len: rand(10, 28) + layer * 8,
          layer
        });
      } else if (type === "sandstorm") {
        const layer = Math.random() < 0.35 ? 0 : 1;
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: rand(2.5, 7) + layer * 3,
          vy: (Math.random() - 0.5) * (layer === 0 ? 1.2 : 2.4),
          size: rand(0.8, layer === 0 ? 2.2 : 3.5),
          alpha: rand(0.12, layer === 0 ? 0.35 : 0.22),
          layer,
          phase: Math.random() * Math.PI * 2
        });
      } else if (type === "tornado") {
        const heightT = Math.random();
        particles.push({
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          size: rand(0.7, heightT > 0.75 ? 3.2 : 2),
          alpha: rand(0.2, 0.75),
          rot: Math.random() * Math.PI * 2,
          phase: heightT,
          layer: Math.random() < 0.55 ? 0 : 1
        });
      }
    }
    const dustClouds = type === "sandstorm" && !reduced && (!lite || shopCard) ? Array.from({ length: 8 }, () => ({
      x: Math.random() * w,
      y: rand(h * 0.2, h * 0.85),
      r: rand(60, 140),
      vx: rand(0.3, 0.9),
      alpha: rand(0.04, 0.1)
    })) : [];
    return {
      type,
      particles,
      frameCount: 0,
      tornadoAngle: 0,
      tornadoX: w * 0.34,
      tornadoY: h * 0.52,
      lightningFlash: 0,
      lightningTimer: rand(40, 120),
      lightningBolt: null,
      windPhase: Math.random() * Math.PI * 2,
      dustClouds
    };
  }
  function buildLightningBolt(w, h) {
    const startX = w * rand(0.25, 0.75);
    const pts = [startX, 0];
    let x = startX;
    let y = 0;
    const segments = 7 + Math.floor(Math.random() * 5);
    for (let i = 0; i < segments; i++) {
      x += rand(-35, 35);
      y += h / segments + rand(-8, 12);
      pts.push(x, Math.min(h * 0.92, y));
      if (Math.random() < 0.35 && i > 1) {
        const branchX = x + rand(15, 45) * (Math.random() < 0.5 ? -1 : 1);
        const branchY = y + rand(10, 30);
        pts.push(x, y, branchX, branchY);
        pts.push(x, y);
      }
    }
    return pts;
  }
  function strokeLightning(ctx, pts, alpha) {
    if (pts.length < 4) return;
    ctx.save();
    ctx.strokeStyle = `rgba(220, 235, 255, ${alpha})`;
    ctx.lineWidth = 2.5;
    ctx.shadowBlur = 18;
    ctx.shadowColor = `rgba(180, 210, 255, ${alpha * 0.9})`;
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) {
      ctx.lineTo(pts[i], pts[i + 1]);
    }
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.85})`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  function drawStormAtmosphere(ctx, w, h, frame, lite) {
    const topGrad = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    topGrad.addColorStop(0, "rgba(8, 12, 22, 0.45)");
    topGrad.addColorStop(1, "rgba(8, 12, 22, 0)");
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, w, h * 0.55);
    if (!lite) {
      ctx.fillStyle = "rgba(20, 30, 50, 0.08)";
      for (let i = 0; i < 3; i++) {
        const y = h * (0.08 + i * 0.07) + Math.sin(frame * 6e-3 + i * 1.2) * 8;
        ctx.beginPath();
        for (let x = -20; x <= w + 20; x += 14) {
          const py = y + Math.sin(x * 8e-3 + frame * 0.01 + i) * 6;
          if (x === -20) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        }
        ctx.lineTo(w + 20, h * 0.35);
        ctx.lineTo(-20, h * 0.35);
        ctx.closePath();
        ctx.fill();
      }
    }
    const mist = ctx.createLinearGradient(0, h * 0.75, 0, h);
    mist.addColorStop(0, "rgba(80, 100, 130, 0)");
    mist.addColorStop(1, "rgba(60, 80, 110, 0.12)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, h * 0.75, w, h * 0.25);
  }
  function drawBlizzardAtmosphere(ctx, w, h, frame) {
    const whiteout = 0.04 + Math.sin(frame * 3e-3) * 0.03;
    ctx.fillStyle = `rgba(230, 240, 255, ${whiteout})`;
    ctx.fillRect(0, 0, w, h);
    const floor = ctx.createLinearGradient(0, h * 0.82, 0, h);
    floor.addColorStop(0, "rgba(255, 255, 255, 0)");
    floor.addColorStop(1, "rgba(220, 235, 255, 0.14)");
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.82, w, h * 0.18);
  }
  function drawSandAtmosphere(ctx, w, h, state) {
    const haze = ctx.createLinearGradient(0, 0, w, 0);
    haze.addColorStop(0, "rgba(160, 100, 50, 0.06)");
    haze.addColorStop(0.5, "rgba(200, 140, 70, 0.1)");
    haze.addColorStop(1, "rgba(140, 85, 40, 0.08)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, w, h);
    for (const cloud of state.dustClouds) {
      cloud.x += cloud.vx;
      if (cloud.x > w + cloud.r) cloud.x = -cloud.r;
      const g = ctx.createRadialGradient(cloud.x, cloud.y, 0, cloud.x, cloud.y, cloud.r);
      g.addColorStop(0, `rgba(210, 160, 90, ${cloud.alpha})`);
      g.addColorStop(0.6, `rgba(180, 120, 60, ${cloud.alpha * 0.5})`);
      g.addColorStop(1, "rgba(160, 100, 50, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cloud.x, cloud.y, cloud.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function tornadoCloudY(h) {
    return h * 0.07;
  }
  function tornadoGroundY(h) {
    return h * 0.86;
  }
  function funnelRadius(t, w) {
    const top = w * 0.115;
    const neck = w * 0.022;
    const base = w * 0.095;
    if (t <= 0.1) return top + (neck * 1.35 - top) * (t / 0.1);
    if (t <= 0.68) {
      const mid = (t - 0.1) / 0.58;
      return neck * 1.35 + (neck - neck * 1.35) * mid;
    }
    const end = (t - 0.68) / 0.32;
    return neck + (base - neck) * end;
  }
  function funnelPoint(cx, cloudY, groundY, t, twist, w) {
    const y = cloudY + t * (groundY - cloudY);
    const r = funnelRadius(t, w);
    return { x: cx + Math.cos(twist) * r, y, r };
  }
  function drawTornadoScene(ctx, state, w, h, lite) {
    const cx = state.tornadoX;
    const cloudY = tornadoCloudY(h);
    const groundY = tornadoGroundY(h);
    const angle = state.tornadoAngle;
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.45);
    sky.addColorStop(0, "rgba(18, 22, 28, 0.55)");
    sky.addColorStop(0.35, "rgba(35, 40, 48, 0.28)");
    sky.addColorStop(1, "rgba(35, 40, 48, 0)");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.45);
    const wallCloud = ctx.createRadialGradient(cx, cloudY, 0, cx, cloudY, w * 0.42);
    wallCloud.addColorStop(0, "rgba(48, 52, 58, 0.55)");
    wallCloud.addColorStop(0.45, "rgba(38, 42, 50, 0.38)");
    wallCloud.addColorStop(1, "rgba(30, 34, 42, 0)");
    ctx.fillStyle = wallCloud;
    ctx.beginPath();
    ctx.ellipse(cx, cloudY, w * 0.38, h * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(22, 26, 32, 0.45)";
    ctx.beginPath();
    ctx.ellipse(cx, cloudY + h * 0.018, w * 0.22, h * 0.028, 0, 0, Math.PI * 2);
    ctx.fill();
    const coreSteps = lite ? 28 : 44;
    ctx.beginPath();
    for (let i = 0; i <= coreSteps; i++) {
      const t = i / coreSteps;
      const twist = angle * 1.2 + t * 6.5;
      const pt = funnelPoint(cx, cloudY, groundY, t, twist, w);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    for (let i = coreSteps; i >= 0; i--) {
      const t = i / coreSteps;
      const twist = angle * 1.2 + t * 6.5 + Math.PI;
      const pt = funnelPoint(cx, cloudY, groundY, t, twist, w);
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    const coreFill = ctx.createLinearGradient(cx, cloudY, cx, groundY);
    coreFill.addColorStop(0, "rgba(55, 58, 65, 0.38)");
    coreFill.addColorStop(0.45, "rgba(35, 38, 45, 0.52)");
    coreFill.addColorStop(1, "rgba(75, 68, 58, 0.35)");
    ctx.fillStyle = coreFill;
    ctx.fill();
    const ribbons = lite ? 7 : 13;
    for (let rib = 0; rib < ribbons; rib++) {
      const phase = rib / ribbons * Math.PI * 2;
      const steps = lite ? 32 : 48;
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const twist = angle * 1.8 + t * 9 + phase;
        const r = funnelRadius(t, w) * (0.92 + Math.sin(t * 20 + rib) * 0.06);
        const y = cloudY + t * (groundY - cloudY);
        const x = cx + Math.cos(twist) * r;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const ribAlpha = 0.1 + rib % 3 * 0.05;
      ctx.strokeStyle = `rgba(${rib % 2 === 0 ? "70, 68, 75" : "90, 82, 72"}, ${ribAlpha})`;
      ctx.lineWidth = 1.2 + rib % 2 * 0.8;
      ctx.lineCap = "round";
      ctx.stroke();
    }
    const innerCore = ctx.createRadialGradient(cx, (cloudY + groundY) * 0.55, 0, cx, (cloudY + groundY) * 0.55, funnelRadius(0.45, w) * 2);
    innerCore.addColorStop(0, "rgba(15, 18, 24, 0.35)");
    innerCore.addColorStop(1, "rgba(15, 18, 24, 0)");
    ctx.fillStyle = innerCore;
    ctx.beginPath();
    ctx.ellipse(cx, (cloudY + groundY) * 0.55, funnelRadius(0.45, w) * 1.1, (groundY - cloudY) * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    const dustPulse = 0.85 + Math.sin(state.frameCount * 0.04) * 0.15;
    const baseGrad = ctx.createRadialGradient(cx, groundY, 0, cx, groundY, w * 0.18 * dustPulse);
    baseGrad.addColorStop(0, "rgba(110, 95, 78, 0.55)");
    baseGrad.addColorStop(0.35, "rgba(85, 75, 62, 0.32)");
    baseGrad.addColorStop(0.7, "rgba(65, 58, 50, 0.12)");
    baseGrad.addColorStop(1, "rgba(60, 55, 48, 0)");
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.ellipse(cx, groundY, w * 0.17 * dustPulse, h * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!lite) {
      ctx.fillStyle = "rgba(95, 82, 68, 0.18)";
      for (let d = 0; d < 3; d++) {
        const ox = cx + Math.cos(angle * 2 + d * 2.1) * w * 0.06;
        ctx.beginPath();
        ctx.ellipse(ox, groundY + h * 8e-3, w * 0.07, h * 0.022, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return { cx, cloudY, groundY };
  }
  function updateTornadoDebris(p, state, w, h, lite) {
    const cloudY = tornadoCloudY(h);
    const groundY = tornadoGroundY(h);
    const cx = state.tornadoX;
    let t = p.phase ?? 0.5;
    t += (lite ? 12e-4 : 2e-3) * (p.layer === 0 ? 1.4 : 0.85);
    if (t > 1) t -= 1;
    p.phase = t;
    p.rot = (p.rot ?? 0) + (lite ? 0.06 : 0.095) * (1.1 - t * 0.35);
    const r = funnelRadius(t, w) * (p.layer === 0 ? 1.05 : 0.82);
    const y = cloudY + t * (groundY - cloudY);
    const targetX = cx + Math.cos(p.rot) * r;
    const targetY = y + Math.sin(p.rot * 2 + state.frameCount * 0.02) * (lite ? 2 : 4);
    p.x += (targetX - p.x) * (lite ? 0.12 : 0.18);
    p.y += (targetY - p.y) * (lite ? 0.12 : 0.18);
  }
  function drawTornadoDebris(ctx, p) {
    const isDust = p.layer === 0;
    const tone = isDust ? "120, 112, 102" : `${95 + p.size * 8 | 0}, ${85 + p.size * 5 | 0}, ${72 + p.size * 4 | 0}`;
    ctx.fillStyle = `rgba(${tone}, ${p.alpha})`;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot ?? 0);
    if (isDust) {
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.6, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-p.size, -p.size * 0.35, p.size * 2, p.size * 0.7);
    }
    ctx.restore();
  }
  function drawDisasterFrame(ctx, state, w, h, reduced, lite) {
    const { type } = state;
    const gust = Math.sin(state.frameCount * 7e-3 + state.windPhase) * (lite ? 1.2 : 2.8);
    state.frameCount++;
    ctx.clearRect(0, 0, w, h);
    if (type === "storm") {
      drawStormAtmosphere(ctx, w, h, state.frameCount, lite);
      state.lightningTimer--;
      if (state.lightningTimer <= 0) {
        state.lightningFlash = lite ? 0.55 : 0.75 + Math.random() * 0.25;
        state.lightningBolt = reduced ? null : buildLightningBolt(w, h);
        state.lightningTimer = lite ? rand(70, 130) : rand(35, 85);
      }
      if (state.lightningFlash > 0) {
        state.lightningFlash *= 0.78;
        if (state.lightningFlash < 0.02) {
          state.lightningFlash = 0;
          state.lightningBolt = null;
        }
        ctx.fillStyle = `rgba(160, 190, 230, ${state.lightningFlash * 0.35})`;
        ctx.fillRect(0, 0, w, h);
        if (state.lightningBolt) {
          strokeLightning(ctx, state.lightningBolt, state.lightningFlash);
        }
      }
      for (const p of state.particles) {
        const wind = gust * (p.layer === 0 ? 0.4 : p.layer === 1 ? 0.7 : 1);
        p.x += p.vx + wind;
        p.y += p.vy;
        if (p.y > h + 25) {
          p.y = rand(-30, -8);
          p.x = Math.random() * w;
        }
        const len = p.len ?? 14;
        const slant = p.vx * 0.15;
        ctx.strokeStyle = p.layer === 0 ? `rgba(200, 220, 255, ${p.alpha})` : p.layer === 1 ? `rgba(160, 190, 230, ${p.alpha})` : `rgba(120, 150, 200, ${p.alpha * 0.85})`;
        ctx.lineWidth = p.size;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + slant, p.y + len);
        ctx.stroke();
      }
    }
    if (type === "blizzard") {
      drawBlizzardAtmosphere(ctx, w, h, state.frameCount);
      for (const p of state.particles) {
        const wind = gust * (p.layer === 2 ? 1.1 : p.layer === 1 ? 0.7 : 0.35);
        p.x += p.vx + wind;
        p.y += p.vy;
        if (p.y > h + 8) {
          p.y = -6;
          p.x = Math.random() * w;
        }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        const flicker = 0.85 + Math.sin(state.frameCount * 0.05 + (p.phase ?? 0)) * 0.15;
        const a = p.alpha * flicker;
        if (p.layer === 2 && !lite) {
          ctx.strokeStyle = `rgba(235, 245, 255, ${a * 0.6})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 4 - wind, p.y + 3);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.layer === 0 ? "255,255,255" : "220,240,255"}, ${a})`;
        ctx.fill();
        if (p.layer === 0 && !lite) {
          ctx.beginPath();
          ctx.arc(p.x - p.size * 0.35, p.y - p.size * 0.35, p.size * 0.35, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${a * 0.75})`;
          ctx.fill();
        }
      }
    }
    if (type === "sandstorm") {
      drawSandAtmosphere(ctx, w, h, state);
      for (const p of state.particles) {
        const swirl = Math.sin(p.x * 0.01 + state.frameCount * 0.016 + (p.phase ?? 0)) * 0.7;
        p.x += p.vx + gust * (p.layer === 0 ? 0.5 : 1);
        p.y += p.vy + swirl;
        if (p.x > w + 15) {
          p.x = -12;
          p.y = Math.random() * h;
        }
        const depth = p.layer === 0 ? 1 : 0.65;
        const tone = p.layer === 0 ? "215, 165, 95" : "175, 125, 70";
        ctx.fillStyle = `rgba(${tone}, ${p.alpha * depth})`;
        ctx.fillRect(p.x, p.y, p.size * 2.4, p.size * 0.55);
      }
      const veil = ctx.createLinearGradient(0, 0, 0, h);
      veil.addColorStop(0, "rgba(180, 120, 60, 0.03)");
      veil.addColorStop(0.5, "rgba(160, 100, 50, 0.08)");
      veil.addColorStop(1, "rgba(140, 85, 40, 0.12)");
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, w, h);
    }
    if (type === "tornado") {
      state.tornadoAngle += lite ? 0.032 : 0.055;
      state.tornadoX = w * 0.5 + Math.sin(state.frameCount * 28e-4) * w * 0.06;
      drawTornadoScene(ctx, state, w, h, lite);
      for (const p of state.particles) {
        updateTornadoDebris(p, state, w, h, lite);
        drawTornadoDebris(ctx, p);
      }
    }
  }

  // src/mediakit/disasterFieldBundle.ts
  var TINT_CLASS = {
    blizzard: "mcm-disaster-frost",
    storm: "mcm-disaster-storm",
    sandstorm: "mcm-disaster-sand",
    tornado: "mcm-disaster-tornado"
  };
  function mountLightning(host, intense) {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return () => {
    };
    let flash = 0;
    let pos = { x: 55, y: 22 };
    const flashEl = document.createElement("div");
    flashEl.className = "mcm-lightning-flash absolute inset-0 pointer-events-none";
    const sheetEl = document.createElement("div");
    sheetEl.className = "mcm-lightning-sheet absolute inset-0 pointer-events-none";
    host.appendChild(flashEl);
    host.appendChild(sheetEl);
    let timeoutId = 0;
    let clearId = 0;
    let afterId = 0;
    const apply = () => {
      flashEl.style.opacity = String(flash);
      flashEl.style.backgroundPosition = `${pos.x}% ${pos.y}%`;
      sheetEl.style.opacity = String(flash * 0.55);
      sheetEl.style.background = `radial-gradient(circle at ${pos.x}% ${pos.y}%, rgba(255,255,255,0.75) 0%, rgba(200,220,255,0.35) 12%, transparent 45%)`;
    };
    const schedule = () => {
      timeoutId = window.setTimeout(() => {
        pos = { x: 30 + Math.random() * 40, y: 15 + Math.random() * 25 };
        flash = intense ? 0.65 + Math.random() * 0.35 : 0.45 + Math.random() * 0.45;
        apply();
        afterId = window.setTimeout(() => {
          flash *= 0.35;
          apply();
        }, 50);
        clearId = window.setTimeout(() => {
          flash = 0;
          apply();
          schedule();
        }, intense ? 120 + Math.random() * 100 : 90 + Math.random() * 120);
      }, intense ? 1200 + Math.random() * 2200 : 2200 + Math.random() * 5e3);
    };
    schedule();
    return () => {
      window.clearTimeout(timeoutId);
      window.clearTimeout(clearId);
      window.clearTimeout(afterId);
      flashEl.remove();
      sheetEl.remove();
    };
  }
  function appendOverlayExtras(type, host) {
    const cleanups = [];
    if (type === "storm") {
      cleanups.push(mountLightning(host, true));
    }
    if (type === "tornado") {
      const el = document.createElement("div");
      el.className = "absolute inset-0 mcm-tornado-vignette";
      host.appendChild(el);
      cleanups.push(() => el.remove());
    }
    if (type === "sandstorm") {
      const haze = document.createElement("div");
      haze.className = "absolute inset-0 mcm-sand-haze";
      const wind = document.createElement("div");
      wind.className = "absolute inset-0 mcm-sand-wind";
      host.appendChild(haze);
      host.appendChild(wind);
      cleanups.push(() => {
        haze.remove();
        wind.remove();
      });
    }
    if (type === "blizzard") {
      const ice = document.createElement("div");
      ice.className = "absolute inset-0 mcm-ice-vignette";
      const crystals = document.createElement("div");
      crystals.className = "absolute inset-0 mcm-frost-crystals";
      const wind = document.createElement("div");
      wind.className = "absolute inset-0 mcm-blizzard-wind";
      host.appendChild(ice);
      host.appendChild(crystals);
      host.appendChild(wind);
      cleanups.push(() => {
        ice.remove();
        crystals.remove();
        wind.remove();
      });
    }
    return () => cleanups.forEach((fn) => fn());
  }
  function mountField(root) {
    const type = root.dataset.disaster;
    if (!type) return () => {
    };
    root.classList.add("mcm-shop-extra-disaster-overlay");
    const tint = document.createElement("div");
    tint.className = `absolute inset-0 mcm-shop-extra-disaster-tint ${TINT_CLASS[type]}`;
    root.appendChild(tint);
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 w-full h-full";
    root.appendChild(canvas);
    const cleanupExtras = appendOverlayExtras(type, root);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return () => {
        cleanupExtras();
        root.replaceChildren();
      };
    }
    let state = null;
    let animId = 0;
    let w = 0;
    let h = 0;
    let visible = true;
    let lastFrame = 0;
    const interval = reduced ? Infinity : 1e3 / 30;
    const resize = () => {
      const dpr = reduced ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const rect = root.getBoundingClientRect();
      w = Math.max(1, Math.floor(rect.width));
      h = Math.max(1, Math.floor(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state = createDisasterCanvasState(type, w, h, reduced, false, true);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    const intersection = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    intersection.observe(root);
    resize();
    const draw = (now) => {
      animId = requestAnimationFrame(draw);
      if (!visible || document.hidden) return;
      if (now - lastFrame < interval) return;
      lastFrame = now;
      if (!state || w <= 0 || h <= 0) return;
      drawDisasterFrame(ctx, state, w, h, reduced, false);
    };
    if (reduced && state) {
      drawDisasterFrame(ctx, state, w, h, reduced, false);
    } else {
      animId = requestAnimationFrame(draw);
    }
    return () => {
      observer.disconnect();
      intersection.disconnect();
      cancelAnimationFrame(animId);
      cleanupExtras();
      root.replaceChildren();
    };
  }
  function mountMkDisasterFields() {
    if (document.documentElement.dataset.mkDisasterMounted === "1") return;
    document.documentElement.dataset.mkDisasterMounted = "1";
    const fields = document.querySelectorAll(".mk-shop-disaster-field [data-disaster-canvas]");
    const cleanups = [];
    fields.forEach((el) => cleanups.push(mountField(el)));
    window.addEventListener(
      "beforeunload",
      () => {
        cleanups.forEach((fn) => fn());
      },
      { once: true }
    );
  }
  if (typeof window !== "undefined") {
    window.MkDisasterField = { mount: mountMkDisasterFields };
  }
  return __toCommonJS(disasterFieldBundle_exports);
})();
