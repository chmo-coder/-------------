(() => {
  'use strict';

  // --------------------------------------------------
  // CONFIG
  // --------------------------------------------------
  const W = 960;
  const H = 600;
  const WATER_TOP = 130;
  const WATER_BOTTOM = 540;
  const SAND_TOP = 520;
  const GAME_DURATION = 60; // seconds
  const SCORE_GOOD = 200;
  const SCORE_BAD = -200;
  const MAX_FISH = 11;
  const MIN_FISH = 7;
  const SPAWN_INTERVAL_MIN = 700;
  const SPAWN_INTERVAL_MAX = 1400;

  // Star thresholds
  function calcStars(score) {
    if (score >= 2200) return 3;
    if (score >= 1600) return 2;
    if (score >= 1000) return 1;
    return 0;
  }

  function starsCaption(stars) {
    switch (stars) {
      case 3: return 'Отлично! Вы мастер рыбалки!';
      case 2: return 'Очень хорошо! Почти идеально!';
      case 1: return 'Неплохо! Есть куда расти.';
      default: return 'Попробуйте ещё раз — вы точно сможете лучше!';
    }
  }

  // --------------------------------------------------
  // DOM
  // --------------------------------------------------
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const timerEl = document.getElementById('timer');
  const scoreEl = document.getElementById('score');
  const timerPill = document.getElementById('timer-pill');
  const scorePill = document.querySelector('.score-pill');
  const overlayStart = document.getElementById('overlay-start');
  const overlayEnd = document.getElementById('overlay-end');
  const btnStart = document.getElementById('btn-start');
  const btnRestart = document.getElementById('btn-restart');
  const finalScoreEl = document.getElementById('final-score');
  const starsEl = document.getElementById('stars');
  const starsCaptionEl = document.getElementById('stars-caption');
  const statCaughtEl = document.getElementById('stat-caught');
  const statSkeletonsEl = document.getElementById('stat-skeletons');

  // --------------------------------------------------
  // ASSETS
  // --------------------------------------------------
  const ASSET_PATH = 'assets/';
  const FISH_IMAGES = {
    blue: 'fish_blue.png',
    brown: 'fish_brown.png',
    green: 'fish_green.png',
    orange: 'fish_orange.png',
    pink: 'fish_pink.png',
    red: 'fish_red.png',
    greenOutline: 'fish_green_outline.png',
    orangeOutline: 'fish_orange_outline.png'
  };
  const SKELETON_IMAGES = {
    blue: 'fish_blue_skeleton.png',
    green: 'fish_green_skeleton.png',
    orange: 'fish_orange_skeleton.png',
    pink: 'fish_pink_skeleton.png',
    red: 'fish_red_skeleton.png'
  };
  const DECOR_IMAGES = {
    seaweedA: 'seaweed_green_a.png',
    seaweedB: 'seaweed_green_b.png',
    seaweedC: 'seaweed_green_c.png',
    seaweedD: 'seaweed_green_d.png',
    seaweedPinkA: 'seaweed_pink_a.png',
    seaweedOrangeA: 'seaweed_orange_a.png',
    rockA: 'rock_a.png',
    rockB: 'rock_b.png',
    bubbleA: 'bubble_a.png',
    bubbleB: 'bubble_b.png',
    bubbleC: 'bubble_c.png'
  };

  const images = {};
  let assetsReady = false;

  function loadImage(name, src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { images[name] = img; resolve(img); };
      img.onerror = () => { console.warn('Failed to load', src); resolve(null); };
      img.src = src;
    });
  }

  function loadAssets() {
    const tasks = [];
    for (const [k, v] of Object.entries(FISH_IMAGES)) tasks.push(loadImage('fish_' + k, ASSET_PATH + v));
    for (const [k, v] of Object.entries(SKELETON_IMAGES)) tasks.push(loadImage('skel_' + k, ASSET_PATH + v));
    for (const [k, v] of Object.entries(DECOR_IMAGES)) tasks.push(loadImage('decor_' + k, ASSET_PATH + v));
    return Promise.all(tasks).then(() => { assetsReady = true; });
  }

  // --------------------------------------------------
  // GAME STATE
  // --------------------------------------------------
  let state = 'idle'; // idle | playing | over
  let score = 0;
  let timeLeft = GAME_DURATION;
  let lastTimestamp = 0;
  let spawnTimer = 0;
  let nextSpawnIn = 1000;
  let fishList = [];
  let particles = [];
  let floatTexts = [];
  let bubbles = [];
  let caughtGood = 0;
  let caughtBad = 0;
  let shakeTime = 0;
  let shakeMag = 0;

  // Hook / rod
  const rod = {
    tipX: W / 2,
    tipY: 86,
    // target position (pointer)
    targetX: W / 2,
    targetY: 320,
    // actual hook position (smoothed)
    hookX: W / 2,
    hookY: 320,
    // hook radius for collision
    radius: 26,
    // cooldown after catch to prevent double-catch
    catchCooldown: 0
  };

  // pointer tracking
  let pointer = { x: W / 2, y: 320, active: false };

  // --------------------------------------------------
  // UTIL
  // --------------------------------------------------
  function rand(min, max) { return Math.random() * (max - min) + min; }
  function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function pick(obj) {
    const keys = Object.keys(obj);
    return obj[keys[randInt(0, keys.length - 1)]];
  }
  function pickKey(obj) {
    const keys = Object.keys(obj);
    return keys[randInt(0, keys.length - 1)];
  }

  // --------------------------------------------------
  // COORDINATE MAPPING (CSS-scaled canvas)
  // --------------------------------------------------
  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  function setPointerFromEvent(e) {
    const p = canvasPoint(e.clientX, e.clientY);
    pointer.x = clamp(p.x, 40, W - 40);
    pointer.y = clamp(p.y, WATER_TOP + 30, WATER_BOTTOM - 30);
    pointer.active = true;
  }

  canvas.addEventListener('pointermove', (e) => {
    setPointerFromEvent(e);
  });
  canvas.addEventListener('pointerdown', (e) => {
    setPointerFromEvent(e);
    // On touch, prevent scrolling while playing
    if (state === 'playing') e.preventDefault();
  });
  canvas.addEventListener('pointerleave', () => {
    // keep last position
  });

  // prevent page scroll on touch over canvas
  canvas.addEventListener('touchmove', (e) => { if (state === 'playing') e.preventDefault(); }, { passive: false });

  // --------------------------------------------------
  // FISH
  // --------------------------------------------------
  function createFish(forceType) {
    const isSkeleton = forceType ? forceType === 'skeleton' : Math.random() < 0.28;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const speed = rand(55, 120) * (isSkeleton ? 0.9 : 1);
    const size = rand(0.85, 1.15);
    const y = rand(WATER_TOP + 55, WATER_BOTTOM - 55);
    const margin = 100;
    const x = dir === 1 ? -margin : W + margin;

    let imgKey, img;
    if (isSkeleton) {
      const k = pickKey(SKELETON_IMAGES);
      imgKey = 'skel_' + k;
      img = images[imgKey];
    } else {
      const k = pickKey(FISH_IMAGES);
      imgKey = 'fish_' + k;
      img = images[imgKey];
    }

    const baseW = img ? img.width : 60;
    const baseH = img ? img.height : 42;
    const scale = size * 1.05;

    return {
      type: isSkeleton ? 'skeleton' : 'normal',
      imgKey,
      img,
      x,
      y,
      dir,
      speed,
      baseW,
      baseH,
      w: baseW * scale,
      h: baseH * scale,
      scale,
      // gentle vertical bob
      bobPhase: rand(0, Math.PI * 2),
      bobAmp: rand(4, 14),
      bobSpeed: rand(1.2, 2.4),
      // rotation tilt
      tilt: rand(-0.04, 0.04),
      alive: true,
      catchAnim: 0
    };
  }

  function spawnFish(forceType) {
    if (fishList.length >= MAX_FISH) return;
    fishList.push(createFish(forceType));
  }

  function ensureFish() {
    // keep a healthy mix and minimum count
    while (fishList.length < MIN_FISH) {
      spawnFish();
    }
  }

  function seedFish() {
    fishList = [];
    // place some fish already on screen so it doesn't feel empty
    const count = 9;
    for (let i = 0; i < count; i++) {
      const f = createFish(i < 2 ? 'skeleton' : (i < 4 ? 'normal' : undefined));
      // scatter on screen
      f.x = rand(60, W - 60);
      f.y = rand(WATER_TOP + 55, WATER_BOTTOM - 55);
      fishList.push(f);
    }
  }

  // --------------------------------------------------
  // BUBBLES (ambient)
  // --------------------------------------------------
  function spawnBubble() {
    const keys = ['decor_bubbleA', 'decor_bubbleB', 'decor_bubbleC'];
    const k = keys[randInt(0, keys.length - 1)];
    bubbles.push({
      img: images[k],
      x: rand(30, W - 30),
      y: rand(SAND_TOP - 20, SAND_TOP + 10),
      vy: rand(-18, -35),
      vx: rand(-8, 8),
      life: rand(2.5, 5),
      maxLife: 0,
      size: rand(0.5, 1)
    });
    const b = bubbles[bubbles.length - 1];
    b.maxLife = b.life;
  }

  function updateBubbles(dt) {
    // ambient spawn
    if (Math.random() < dt * 0.8 && bubbles.length < 18) spawnBubble();
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.y += b.vy * dt;
      b.x += b.vx * dt;
      b.life -= dt;
      if (b.life <= 0 || b.y < WATER_TOP + 10) bubbles.splice(i, 1);
    }
  }

  function drawBubbles() {
    for (const b of bubbles) {
      if (!b.img) continue;
      const alpha = clamp(b.life / (b.maxLife * 0.3), 0, 1) * 0.7;
      ctx.globalAlpha = alpha;
      const w = b.img.width * b.size;
      const h = b.img.height * b.size;
      ctx.drawImage(b.img, b.x - w / 2, b.y - h / 2, w, h);
    }
    ctx.globalAlpha = 1;
  }

  // --------------------------------------------------
  // PARTICLES & FLOATING TEXT
  // --------------------------------------------------
  function spawnCatchParticles(x, y, good) {
    const color = good ? '#7ef2b8' : '#ff9a9a';
    const count = good ? 10 : 8;
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(30, 140);
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (good ? 30 : 0),
        life: rand(0.35, 0.75),
        maxLife: 0,
        r: rand(2, 5),
        color
      });
      particles[particles.length - 1].maxLife = particles[particles.length - 1].life;
    }
  }

  function spawnFloatText(x, y, text, good) {
    floatTexts.push({
      x, y,
      text,
      good,
      life: 1.1,
      maxLife: 1.1,
      vy: -55
    });
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const t = floatTexts[i];
      t.y += t.vy * dt;
      t.life -= dt;
      if (t.life <= 0) floatTexts.splice(i, 1);
    }
  }

  function drawParticles() {
    for (const p of particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const t of floatTexts) {
      const a = clamp(t.life / t.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.font = 'bold 28px Rubik, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = t.good ? '#b8ffd9' : '#ffb3b3';
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 4;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
  // --------------------------------------------------
  // HOOK / CATCHING
  // --------------------------------------------------
  function updateHook(dt) {
    // Ease hook toward pointer (or default) for a pleasant feel
    const targetX = pointer.active ? pointer.x : W / 2;
    const targetY = pointer.active ? pointer.y : 320;
    rod.hookX = lerp(rod.hookX, targetX, 1 - Math.pow(0.001, dt));
    rod.hookY = lerp(rod.hookY, targetY, 1 - Math.pow(0.001, dt));
    // clamp to water
    rod.hookY = clamp(rod.hookY, WATER_TOP + 20, WATER_BOTTOM - 20);
    rod.hookX = clamp(rod.hookX, 30, W - 30);

    if (rod.catchCooldown > 0) rod.catchCooldown -= dt;
  }

  function checkCatches() {
    if (state !== 'playing') return;
    if (rod.catchCooldown > 0) return;

    for (let i = fishList.length - 1; i >= 0; i--) {
      const f = fishList[i];
      if (!f.alive) continue;
      // approximate fish center
      const fx = f.x;
      const fy = f.y;
      // ellipse-ish hit test
      const rx = f.w * 0.42;
      const ry = f.h * 0.42;
      const dx = (rod.hookX - fx) / rx;
      const dy = (rod.hookY - fy) / ry;
      if (dx * dx + dy * dy <= 1) {
        // catch!
        f.alive = false;
        fishList.splice(i, 1);
        rod.catchCooldown = 0.18; // small debounce

        if (f.type === 'skeleton') {
          score += SCORE_BAD;
          caughtBad++;
          spawnFloatText(fx, fy - 10, '-200', false);
          spawnCatchParticles(fx, fy, false);
          triggerShake(6, 0.25);
        } else {
          score += SCORE_GOOD;
          caughtGood++;
          spawnFloatText(fx, fy - 10, '+200', true);
          spawnCatchParticles(fx, fy, true);
        }
        syncHud(true);
        // replenish
        setTimeoutIfPlaying(() => {
          if (fishList.length < MAX_FISH) spawnFish();
        }, rand(300, 900));
        break; // one catch per frame
      }
    }
  }

  function setTimeoutIfPlaying(fn, ms) {
    setTimeout(() => { if (state === 'playing') fn(); }, ms);
  }

  function triggerShake(mag, duration) {
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, duration);
  }

  // --------------------------------------------------
  // HUD
  // --------------------------------------------------
  function syncHud(bumpScore) {
    scoreEl.textContent = String(score);
    const t = Math.max(0, Math.ceil(timeLeft));
    timerEl.textContent = String(t);

    // timer state
    timerPill.classList.toggle('danger', t <= 10 && state === 'playing');
    timerPill.classList.toggle('warning', t > 10 && t <= 20 && state === 'playing');
    if (state !== 'playing') {
      timerPill.classList.remove('danger', 'warning');
    }

    if (bumpScore) {
      scorePill.classList.remove('bump');
      // force reflow to restart animation
      void scorePill.offsetWidth;
      scorePill.classList.add('bump');
    }
  }

  // --------------------------------------------------
  // DRAWING
  // --------------------------------------------------
  function clear() {
    ctx.clearRect(0, 0, W, H);
  }

  function drawBackground() {
    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, WATER_TOP + 40);
    sky.addColorStop(0, '#8edaf7');
    sky.addColorStop(0.6, '#c8effb');
    sky.addColorStop(1, '#b9e8f7');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, WATER_TOP + 40);

    // Soft sun glow
    const sunX = W - 140;
    const sunY = 70;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 120);
    glow.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
    glow.addColorStop(0.4, 'rgba(255, 235, 150, 0.35)');
    glow.addColorStop(1, 'rgba(255, 235, 150, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 140, sunY - 140, 280, 280);

    // Clouds (simple)
    drawCloud(140, 55, 1);
    drawCloud(420, 38, 0.8);
    drawCloud(720, 65, 0.9);

    // Water
    const water = ctx.createLinearGradient(0, WATER_TOP, 0, H);
    water.addColorStop(0, '#3aaee3');
    water.addColorStop(0.35, '#228ec2');
    water.addColorStop(0.7, '#156a9d');
    water.addColorStop(1, '#0f5a86');
    ctx.fillStyle = water;
    ctx.fillRect(0, WATER_TOP, W, H - WATER_TOP);

    // Water surface band
    const surface = ctx.createLinearGradient(0, WATER_TOP - 6, 0, WATER_TOP + 26);
    surface.addColorStop(0, 'rgba(255,255,255,0.55)');
    surface.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = surface;
    ctx.fillRect(0, WATER_TOP - 6, W, 32);

    // Wavy lines on surface
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 3; row++) {
      ctx.beginPath();
      const baseY = WATER_TOP + 10 + row * 14;
      for (let x = 0; x <= W; x += 8) {
        const y = baseY + Math.sin((x + performance.now() * 0.03 + row * 60) * 0.03) * 3;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Light rays in water
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = '#d8f6ff';
    for (let i = 0; i < 5; i++) {
      const x = 120 + i * 170;
      ctx.beginPath();
      ctx.moveTo(x - 20, WATER_TOP);
      ctx.lineTo(x + 40, WATER_TOP);
      ctx.lineTo(x + 120, SAND_TOP);
      ctx.lineTo(x - 60, SAND_TOP);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Sandy bottom
    const sand = ctx.createLinearGradient(0, SAND_TOP, 0, H);
    sand.addColorStop(0, '#ead89a');
    sand.addColorStop(0.3, '#e2cb86');
    sand.addColorStop(1, '#cfae63');
    ctx.fillStyle = sand;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, SAND_TOP + 20);
    // gentle dune
    for (let x = 0; x <= W; x += 20) {
      const y = SAND_TOP + 14 + Math.sin(x * 0.012) * 10 + Math.sin(x * 0.028 + 1) * 5;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Sand highlight edge
    ctx.strokeStyle = 'rgba(255, 245, 200, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 10) {
      const y = SAND_TOP + 14 + Math.sin(x * 0.012) * 10 + Math.sin(x * 0.028 + 1) * 5;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function drawCloud(cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    blob(0, 0, 44, 22);
    blob(-34, 6, 28, 18);
    blob(36, 8, 30, 18);
    blob(-10, -10, 26, 18);
    blob(18, -8, 24, 16);
    ctx.restore();
  }

  function blob(x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDecor() {
    // Seaweed and rocks along bottom
    const items = [
      { img: images.decor_seaweedA, x: 60, y: SAND_TOP + 18, scale: 1.1, anchor: 'bottom' },
      { img: images.decor_seaweedC, x: 150, y: SAND_TOP + 22, scale: 0.9, anchor: 'bottom' },
      { img: images.decor_seaweedPinkA, x: 280, y: SAND_TOP + 18, scale: 0.9, anchor: 'bottom' },
      { img: images.decor_rockA, x: 420, y: SAND_TOP + 36, scale: 1.1, anchor: 'bottom' },
      { img: images.decor_seaweedB, x: 560, y: SAND_TOP + 20, scale: 1.0, anchor: 'bottom' },
      { img: images.decor_seaweedOrangeA, x: 700, y: SAND_TOP + 22, scale: 0.95, anchor: 'bottom' },
      { img: images.decor_rockB, x: 800, y: SAND_TOP + 40, scale: 1.0, anchor: 'bottom' },
      { img: images.decor_seaweedD, x: 900, y: SAND_TOP + 18, scale: 1.1, anchor: 'bottom' }
    ];

    for (const it of items) {
      if (!it.img) continue;
      const w = it.img.width * it.scale;
      const h = it.img.height * it.scale;
      // gentle sway for seaweed
      const sway = it.img.src && it.img.src.indexOf('seaweed') !== -1
        ? Math.sin(performance.now() * 0.0012 + it.x * 0.05) * 3
        : 0;
      ctx.save();
      ctx.translate(it.x + sway * 0.3, it.y);
      if (sway !== 0) ctx.rotate(sway * 0.01);
      ctx.drawImage(it.img, -w / 2, -h, w, h);
      ctx.restore();
    }
  }

  function drawFish() {
    for (const f of fishList) {
      if (!f.alive || !f.img) continue;
      const bob = Math.sin(performance.now() * 0.001 * f.bobSpeed + f.bobPhase) * f.bobAmp;
      const drawX = f.x;
      const drawY = f.y + bob;

      ctx.save();
      ctx.translate(drawX, drawY);
      // Sprites face RIGHT by default in this pack.
      // Flip horizontally when swimming left so the head points in the movement direction.
      const faceScale = f.dir === -1 ? -1 : 1;
      ctx.scale(faceScale * f.scale, f.scale);
      ctx.rotate(f.tilt);

      // subtle shadow
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = '#00334d';
      ctx.beginPath();
      ctx.ellipse(2, f.baseH * 0.32, f.baseW * 0.38, f.baseH * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // draw fish
      ctx.drawImage(f.img, -f.baseW / 2, -f.baseH / 2, f.baseW, f.baseH);

      // skeleton tint outline glow (subtle red hint)
      if (f.type === 'skeleton') {
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.ellipse(0, 0, f.baseW * 0.35, f.baseH * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }
  }

  function drawRodAndHook() {
    const tipX = rod.tipX;
    const tipY = rod.tipY;
    const hx = rod.hookX;
    const hy = rod.hookY;

    // Rod (a simple stylized rod from top edge)
    ctx.save();
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tipX - 70, -10);
    ctx.quadraticCurveTo(tipX - 30, 30, tipX, tipY);
    ctx.stroke();

    // Rod tip ferrule
    ctx.strokeStyle = '#c9a46a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tipX - 10, tipY - 8);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Fishing line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    // slight sag
    const midX = (tipX + hx) / 2;
    const midY = (tipY + hy) / 2 + 18;
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo(midX, midY, hx, hy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Hook
    ctx.save();
    ctx.translate(hx, hy);

    // hook glow
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    // hook metal
    ctx.strokeStyle = '#e6edf2';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 6);
    ctx.arc(-5, 6, 5, 0, Math.PI * 0.85, false);
    ctx.stroke();

    // hook eye
    ctx.strokeStyle = '#f3f7fa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -14, 3, 0, Math.PI * 2);
    ctx.stroke();

    // small barb
    ctx.beginPath();
    ctx.moveTo(-9.5, 9);
    ctx.lineTo(-6.5, 5.5);
    ctx.stroke();

    ctx.restore();

    // crosshair hint around hook (subtle) when playing
    if (state === 'playing') {
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(hx, hy, rod.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawVignette() {
    const g = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.2, W / 2, H * 0.5, H * 0.85);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,30,50,0.22)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function render() {
    ctx.save();
    // screen shake
    if (shakeTime > 0) {
      const sx = (Math.random() - 0.5) * shakeMag;
      const sy = (Math.random() - 0.5) * shakeMag;
      ctx.translate(sx, sy);
    }

    clear();
    drawBackground();
    drawBubbles();
    drawDecor();
    drawFish();
    drawParticles();
    drawRodAndHook();
    drawVignette();

    // Idle hint on canvas
    if (state === 'idle') {
      // soft dim bottom hint is handled by overlay; nothing extra needed
    }

    ctx.restore();
  }

  // --------------------------------------------------
  // UPDATE LOOP
  // --------------------------------------------------
  function update(dt) {
    // clamp dt to avoid huge jumps when tab was hidden
    dt = Math.min(dt, 0.05);

    updateBubbles(dt);
    updateParticles(dt);
    updateHook(dt);

    if (shakeTime > 0) {
      shakeTime -= dt;
      if (shakeTime <= 0) { shakeTime = 0; shakeMag = 0; }
    }

    if (state !== 'playing') return;

    // timer
    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      syncHud(false);
      endGame();
      return;
    }

    // spawn fish periodically
    spawnTimer += dt * 1000;
    if (spawnTimer >= nextSpawnIn) {
      spawnTimer = 0;
      nextSpawnIn = rand(SPAWN_INTERVAL_MIN, SPAWN_INTERVAL_MAX);
      if (fishList.length < MAX_FISH) {
        spawnFish();
        // occasional extra skeleton to keep tension
        if (Math.random() < 0.18 && fishList.length < MAX_FISH) spawnFish('skeleton');
      }
    }

    // move fish
    for (let i = fishList.length - 1; i >= 0; i--) {
      const f = fishList[i];
      f.x += f.dir * f.speed * dt;

      // off-screen cleanup
      const margin = 140;
      if ((f.dir === 1 && f.x > W + margin) || (f.dir === -1 && f.x < -margin)) {
        fishList.splice(i, 1);
      }
    }

    ensureFish();
    checkCatches();
    syncHud(false);
  }

  function loop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // --------------------------------------------------
  // GAME FLOW
  // --------------------------------------------------
  function resetGame() {
    score = 0;
    timeLeft = GAME_DURATION;
    spawnTimer = 0;
    nextSpawnIn = 800;
    caughtGood = 0;
    caughtBad = 0;
    particles = [];
    floatTexts = [];
    bubbles = [];
    shakeTime = 0;
    shakeMag = 0;
    rod.hookX = W / 2;
    rod.hookY = 320;
    rod.catchCooldown = 0;
    pointer.active = false;
    pointer.x = W / 2;
    pointer.y = 320;
    seedFish();
    // seed a few ambient bubbles
    for (let i = 0; i < 8; i++) {
      spawnBubble();
      bubbles[bubbles.length - 1].y = rand(WATER_TOP + 60, SAND_TOP);
    }
    syncHud(false);
  }

  function startGame() {
    resetGame();
    state = 'playing';
    overlayStart.classList.add('hidden');
    overlayEnd.classList.add('hidden');
    // reset timer pill state
    timerPill.classList.remove('danger', 'warning');
    syncHud(false);
  }

  function endGame() {
    state = 'over';
    timerPill.classList.remove('danger', 'warning');
    showResult();
  }

  function showResult() {
    finalScoreEl.textContent = String(score);
    statCaughtEl.textContent = String(caughtGood);
    statSkeletonsEl.textContent = String(caughtBad);

    const stars = calcStars(score);
    const starEls = starsEl.querySelectorAll('.star');
    starEls.forEach((el, i) => {
      const earned = i < stars;
      el.classList.toggle('earned', earned);
      el.classList.remove('pop');
    });

    starsCaptionEl.textContent = starsCaption(stars);

    overlayEnd.classList.remove('hidden');

    // animate stars in with a stagger
    starEls.forEach((el, i) => {
      if (i < stars) {
        setTimeout(() => {
          el.classList.add('pop');
        }, 200 + i * 220);
      }
    });
  }

  // --------------------------------------------------
  // UI EVENTS
  // --------------------------------------------------
  btnStart.addEventListener('click', (e) => {
    e.preventDefault();
    startGame();
  });

  btnRestart.addEventListener('click', (e) => {
    e.preventDefault();
    startGame();
  });

  // Allow Enter/Space on focused buttons naturally (buttons do this by default)

  // Prevent space/enter from scrolling page when overlays are visible
  window.addEventListener('keydown', (e) => {
    if ((e.code === 'Space' || e.code === 'Enter') && (state === 'idle' || state === 'over')) {
      // if focus is on a button, let it behave normally
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (tag !== 'BUTTON') {
        e.preventDefault();
        if (state === 'idle') startGame();
        else startGame();
      }
    }
  });

  // --------------------------------------------------
  // BOOT
  // --------------------------------------------------
  function boot() {
    resetGame();
    render();
    // load assets, then rerender (images will appear)
    loadAssets().then(() => {
      // re-seed so fish have image references resolved (they were captured at creation)
      // but our objects hold the img reference directly; we need to refresh them
      refreshFishImages();
      render();
    });
    requestAnimationFrame(loop);
  }

  function refreshFishImages() {
    for (const f of fishList) {
      f.img = images[f.imgKey] || f.img;
      if (f.img) {
        f.baseW = f.img.width;
        f.baseH = f.img.height;
        f.w = f.baseW * f.scale;
        f.h = f.baseH * f.scale;
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

})();
