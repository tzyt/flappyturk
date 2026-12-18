(function (global) {
  'use strict';

  const App = (global.TurkiyeyiUcur = global.TurkiyeyiUcur || {});

  const LOGICAL_WIDTH = 480;
  const LOGICAL_HEIGHT = 820;
  const GROUND_HEIGHT = 104;
  const PLAYABLE_BOTTOM = LOGICAL_HEIGHT - GROUND_HEIGHT;

  const PLAYER_X = 136;
  const PLAYER_HIT_RADIUS = 18.5;
  const PLAYER_SCALE = 0.96;

  const GRAVITY = 1520;
  const FLAP_VELOCITY = -465;
  const MAX_FALL_SPEED = 640;

  const PIPE_WIDTH = 82;
  const PIPE_CAP_HEIGHT = 30;
  const PIPE_CAP_OVERHANG = 6;
  const PIPE_SPACING = 286;

  const TOP_THEMES = ['chp', 'hdp', 'iyiparti'];
  const BOTTOM_THEMES = ['usa', 'germany', 'france'];

  // Resmi parti logo görselleri (assets/logos/)
  const PARTY_LOGOS = {
    chp: { src: 'assets/logos/chp.svg', img: null, ready: false },
    hdp: { src: 'assets/logos/hdp.png', img: null, ready: false },
    iyiparti: { src: 'assets/logos/iyi.svg', img: null, ready: false },
  };

  Object.keys(PARTY_LOGOS).forEach((key) => {
    const entry = PARTY_LOGOS[key];
    const img = new Image();
    img.onload = () => {
      entry.img = img;
      entry.ready = true;
    };
    img.src = entry.src;
  });

  const BONUS_TYPES = [
    { id: 'tea', points: 2, label: 'Çay Molası! +2', color: '#fde047', emoji: '🍵', big: false },
    { id: 'togg', points: 3, label: 'TOGG Yerli! +3', color: '#38bdf8', emoji: '🚗', big: true },
    { id: 'bridge', points: 3, label: 'Yeni Köprü! +3', color: '#fb923c', emoji: '🌉', big: true },
    { id: 'highway', points: 2, label: 'Yeni Otoyol! +2', color: '#4ade80', emoji: '🛣️', big: false },
  ];

  const STORAGE_GLOBAL_BEST = 'turkiyeyi_ucur_global_best_v1';
  const STORAGE_CHAR_BEST_PREFIX = 'turkiyeyi_ucur_char_best_v1_';

  function getMedal(score) {
    if (score >= 50) return { emoji: '🏆', name: 'Efsane Pilot' };
    if (score >= 30) return { emoji: '🥇', name: 'Altın Madalya' };
    if (score >= 15) return { emoji: '🥈', name: 'Gümüş Madalya' };
    if (score >= 5) return { emoji: '🥉', name: 'Bronz Madalya' };
    return { emoji: '🛫', name: 'Çaylak Pilot' };
  }

  function readBest(key) {
    try {
      const val = parseInt(global.localStorage.getItem(key), 10);
      return Number.isFinite(val) && val > 0 ? val : 0;
    } catch (_) {
      return 0;
    }
  }

  function writeBest(key, val) {
    try {
      global.localStorage.setItem(key, String(val));
    } catch (_) {
      // yoksay
    }
  }

  function createGame(canvas, callbacks) {
    const ctx = canvas.getContext('2d');
    const cb = callbacks || {};
    const bg = App.Background.create(LOGICAL_WIDTH, LOGICAL_HEIGHT, GROUND_HEIGHT);

    let dpr = Math.min(global.devicePixelRatio || 1, 2);
    function resizeCanvas() {
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = Math.round(LOGICAL_WIDTH * dpr);
      canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
    }
    resizeCanvas();
    global.addEventListener('resize', resizeCanvas);

    // Oyun durumu
    let state = 'menu'; // 'menu' | 'ready' | 'playing' | 'paused' | 'dying' | 'gameover'
    let character = App.Characters.getById('rte');
    let score = 0;
    let bonusCounts = { tea: 0, togg: 0, bridge: 0, highway: 0 };
    let pipesPassed = 0;
    let time = 0;
    let lastTimestamp = 0;
    let stateTimer = 0;
    let gameOverLockUntil = 0;

    // Oyuncu fiziği
    const player = {
      x: PLAYER_X,
      y: PLAYABLE_BOTTOM * 0.44,
      vy: 0,
      rotation: 0,
      wingPhase: 0,
      wingBoost: 0,
      happyTimer: 0,
      flapTimer: 0,
    };

    // Nesne havuzları
    let pipes = [];
    let collectibles = [];
    let particles = [];
    let popups = [];
    let lastGapCenter = PLAYABLE_BOTTOM * 0.48;
    let pipeCounter = 0;
    let bonusSpawnCursor = 0;
    let quoteCursor = 0;

    // Ekran efektleri
    let flashAlpha = 0;
    let shakeTime = 0;
    let shakeIntensity = 0;
    let lastReportedPhaseLabel = '';

    function getGlobalBest() {
      return readBest(STORAGE_GLOBAL_BEST);
    }

    function getCharBest(charId) {
      return readBest(STORAGE_CHAR_BEST_PREFIX + charId);
    }

    function setCharacter(charId) {
      character = App.Characters.getById(charId);
    }

    function getCharacter() {
      return character;
    }

    function getState() {
      return state;
    }

    function currentPipeSpeed() {
      return Math.min(258, 194 + Math.floor(score / 4) * 5.5);
    }

    function currentGapHeight() {
      return Math.max(150, 190 - Math.floor(score / 5) * 4.2);
    }

    function resetRunEntities() {
      score = 0;
      bonusCounts = { tea: 0, togg: 0, bridge: 0, highway: 0 };
      pipesPassed = 0;
      pipeCounter = 0;
      bonusSpawnCursor = Math.floor(Math.random() * BONUS_TYPES.length);
      quoteCursor = 0;
      pipes = [];
      collectibles = [];
      particles = [];
      popups = [];
      flashAlpha = 0;
      shakeTime = 0;
      lastGapCenter = PLAYABLE_BOTTOM * 0.46;

      player.x = PLAYER_X;
      player.y = PLAYABLE_BOTTOM * 0.44;
      player.vy = 0;
      player.rotation = 0;
      player.wingBoost = 0;
      player.happyTimer = 0;
      player.flapTimer = 0;

      bg.setScore(0);
      syncPhaseLabel(true);
      if (cb.onScoreChange) cb.onScoreChange(0, false);
    }

    function syncPhaseLabel(force) {
      const info = bg.getPhaseInfo();
      if (force || info.label !== lastReportedPhaseLabel) {
        lastReportedPhaseLabel = info.label;
        if (cb.onPhaseChange) cb.onPhaseChange(info.label);
      }
    }

    function spawnPipe(spawnX) {
      const idx = pipeCounter;
      pipeCounter += 1;
      const gap = currentGapHeight();
      const minCenter = 114 + gap / 2;
      const maxCenter = PLAYABLE_BOTTOM - 104 - gap / 2;

      const low = Math.max(minCenter, lastGapCenter - 185);
      const high = Math.min(maxCenter, lastGapCenter + 185);
      const gapCenter = low + Math.random() * Math.max(10, high - low);
      lastGapCenter = gapCenter;

      // Üst borular: CHP / HDP / İYİ Parti — Alt borular: ABD / Almanya / Fransa
      const topTheme = TOP_THEMES[(idx + Math.floor(Math.random() * 2)) % TOP_THEMES.length];
      const bottomTheme = BOTTOM_THEMES[(idx + Math.floor(Math.random() * 2)) % BOTTOM_THEMES.length];

      pipes.push({
        x: spawnX,
        gapTop: gapCenter - gap / 2,
        gapBottom: gapCenter + gap / 2,
        topTheme,
        bottomTheme,
        scored: false,
      });

      // Çay, TOGG, Köprü ve Otoyol bonusları
      if (pipeCounter >= 1 && (pipeCounter === 1 || Math.random() < 0.72)) {
        const bonusDef = BONUS_TYPES[bonusSpawnCursor % BONUS_TYPES.length];
        bonusSpawnCursor += 1;
        const offsetY = (Math.random() - 0.5) * Math.min(48, gap * 0.26);
        collectibles.push({
          x: spawnX + PIPE_WIDTH / 2,
          baseY: gapCenter + offsetY,
          y: gapCenter + offsetY,
          bobOffset: Math.random() * Math.PI * 2,
          collected: false,
          radius: 20,
          def: bonusDef,
        });
      }
    }

    function spawnParticles(x, y, count, color, speedScale) {
      const mult = speedScale || 1;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (40 + Math.random() * 120) * mult;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed - 35,
          vy: Math.sin(angle) * speed - 20,
          size: 3 + Math.random() * 4.5,
          alpha: 1,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          color,
        });
      }
    }

    function spawnPopup(x, y, text, color) {
      popups.push({
        x,
        y,
        text,
        color: color || '#ffffff',
        life: 0.92,
        maxLife: 0.92,
      });
    }

    function enterMenu() {
      resetRunEntities();
      state = 'menu';
      if (cb.onStateChange) cb.onStateChange(state);
    }

    function startReady() {
      resetRunEntities();
      state = 'ready';
      if (cb.onStateChange) cb.onStateChange(state);
    }

    function togglePause() {
      if (state === 'playing') {
        state = 'paused';
        if (cb.onStateChange) cb.onStateChange(state);
      } else if (state === 'paused') {
        state = 'playing';
        lastTimestamp = performance.now();
        if (cb.onStateChange) cb.onStateChange(state);
      }
    }

    function flap() {
      if (state === 'ready') {
        state = 'playing';
        spawnPipe(LOGICAL_WIDTH + 100);
        spawnPipe(LOGICAL_WIDTH + 100 + PIPE_SPACING);
        if (cb.onStateChange) cb.onStateChange(state);
      }

      if (state !== 'playing') return;

      player.vy = FLAP_VELOCITY;
      player.wingBoost = 1;
      player.flapTimer = 0.2;
      App.Audio.playFlap(character.wingType);

      // İHA kanatlıysa beyaz jet/iz buharı, değilse normal tüy/parıltı
      if (character.wingType === 'uav') {
        spawnParticles(player.x - 24, player.y + 8, 5, '#e2e8f0', 0.9);
        spawnParticles(player.x - 26, player.y + 8, 2, '#f97316', 0.65);
      } else {
        spawnParticles(player.x - 18, player.y + 8, 6, character.particleColor, 0.85);
      }
    }

    function addScore(points, bonusDef) {
      score += points;
      bg.setScore(score);
      if (cb.onScoreChange) cb.onScoreChange(score, true);
      if (bonusDef) {
        if (bonusDef.big) App.Audio.playMegaBonus();
        else App.Audio.playTeaBonus();
        player.happyTimer = 0.42;
        spawnPopup(player.x + 12, player.y - 36, bonusDef.label, bonusDef.color);
      } else {
        App.Audio.playScore();
        player.happyTimer = 0.24;
        spawnPopup(player.x + 8, player.y - 32, '+1', '#ffffff');
      }
    }

    function triggerHit() {
      if (state !== 'playing') return;
      state = 'dying';
      stateTimer = 0;
      player.vy = -210;
      flashAlpha = 0.72;
      shakeTime = 0.28;
      shakeIntensity = 9;
      App.Audio.playHit();
      spawnParticles(player.x, player.y, 16, '#fbbf24', 1.35);
      spawnParticles(player.x, player.y, 10, '#ef4444', 1.15);
    }

    function finishGameOver() {
      state = 'gameover';
      gameOverLockUntil = performance.now() + 380;

      const prevCharBest = getCharBest(character.id);
      const prevGlobalBest = getGlobalBest();
      let isNewRecord = false;

      const charBest = Math.max(prevCharBest, score);
      const globalBest = Math.max(prevGlobalBest, score);

      if (score > prevCharBest) {
        writeBest(STORAGE_CHAR_BEST_PREFIX + character.id, score);
        isNewRecord = true;
      }
      if (score > prevGlobalBest) {
        writeBest(STORAGE_GLOBAL_BEST, score);
        isNewRecord = true;
      }

      if (isNewRecord && score > 0) {
        App.Audio.playNewRecord();
      }

      const quips = character.quips || ['Harika uçuştu, tekrar dene!'];
      const quip = quips[Math.floor(Math.random() * quips.length)];

      if (cb.onGameOver) {
        cb.onGameOver({
          score,
          charBest,
          globalBest,
          bonusCounts: Object.assign({}, bonusCounts),
          pipesPassed,
          isNewRecord,
          medal: getMedal(score),
          quip,
          character,
        });
      }
      if (cb.onStateChange) cb.onStateChange(state);
    }

    function canQuickRestart() {
      return state === 'gameover' && performance.now() >= gameOverLockUntil;
    }

    function circleRectCollides(cx, cy, cr, rx, ry, rw, rh) {
      const nearestX = Math.max(rx, Math.min(cx, rx + rw));
      const nearestY = Math.max(ry, Math.min(cy, ry + rh));
      const dx = cx - nearestX;
      const dy = cy - nearestY;
      return dx * dx + dy * dy < cr * cr;
    }

    function update(dt) {
      time += dt;

      if (flashAlpha > 0) {
        flashAlpha = Math.max(0, flashAlpha - dt * 2.6);
      }
      if (shakeTime > 0) {
        shakeTime = Math.max(0, shakeTime - dt);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.alpha = Math.max(0, p.life / p.maxLife);
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.life -= dt;
        if (pop.life <= 0) {
          popups.splice(i, 1);
          continue;
        }
        pop.y -= 52 * dt;
      }

      if (state === 'paused') return;

      if (state === 'menu' || state === 'ready') {
        bg.update(dt, 78);
        player.y = PLAYABLE_BOTTOM * 0.44 + Math.sin(time * 4.2) * 11;
        player.rotation = Math.sin(time * 4.2) * 0.08;
        player.wingPhase = Math.sin(time * 12) * 0.55;
        syncPhaseLabel(false);
        return;
      }

      if (state === 'playing') {
        const speed = currentPipeSpeed();
        bg.update(dt, speed);
        syncPhaseLabel(false);

        player.vy = Math.min(MAX_FALL_SPEED, player.vy + GRAVITY * dt);
        player.y += player.vy * dt;

        if (player.y < PLAYER_HIT_RADIUS + 8) {
          player.y = PLAYER_HIT_RADIUS + 8;
          if (player.vy < 0) player.vy = 0;
        }

        const targetRot =
          player.vy < 0
            ? -0.42
            : Math.min(1.22, (player.vy / MAX_FALL_SPEED) * 1.28);
        player.rotation += (targetRot - player.rotation) * Math.min(1, dt * 11);

        player.wingBoost = Math.max(0, player.wingBoost - dt * 4.5);
        player.flapTimer = Math.max(0, player.flapTimer - dt);
        player.happyTimer = Math.max(0, player.happyTimer - dt);
        player.wingPhase =
          Math.sin(time * (14 + player.wingBoost * 24)) * (0.45 + player.wingBoost * 0.55);

        for (let i = pipes.length - 1; i >= 0; i--) {
          const pipe = pipes[i];
          pipe.x -= speed * dt;

          if (!pipe.scored && pipe.x + PIPE_WIDTH / 2 < player.x) {
            pipe.scored = true;
            pipesPassed += 1;
            addScore(1, null);

            // Her boru geçişinde karakterin özlü sözünü hem yaz hem seslendir
            const quotes = character.pipeQuotes || [];
            if (quotes.length > 0) {
              const qIdx = quoteCursor % quotes.length;
              quoteCursor += 1;
              if (cb.onPipeQuote) {
                cb.onPipeQuote(quotes[qIdx], character, qIdx);
              }
            }
          }

          const hitTop = circleRectCollides(
            player.x,
            player.y,
            PLAYER_HIT_RADIUS,
            pipe.x - 2,
            -40,
            PIPE_WIDTH + 4,
            pipe.gapTop + 40
          );
          const hitBottom = circleRectCollides(
            player.x,
            player.y,
            PLAYER_HIT_RADIUS,
            pipe.x - 2,
            pipe.gapBottom,
            PIPE_WIDTH + 4,
            PLAYABLE_BOTTOM - pipe.gapBottom + 20
          );

          if (hitTop || hitBottom) {
            triggerHit();
            return;
          }

          if (pipe.x + PIPE_WIDTH + 24 < 0) {
            pipes.splice(i, 1);
          }
        }

        const rightmost = pipes.length ? pipes[pipes.length - 1].x : 0;
        if (rightmost <= LOGICAL_WIDTH - PIPE_SPACING + 90) {
          spawnPipe(Math.max(LOGICAL_WIDTH + 30, rightmost + PIPE_SPACING));
        }

        for (let i = collectibles.length - 1; i >= 0; i--) {
          const item = collectibles[i];
          item.x -= speed * dt;
          item.y = item.baseY + Math.sin(time * 4.5 + item.bobOffset) * 8;

          if (!item.collected) {
            const dx = player.x - item.x;
            const dy = player.y - item.y;
            const reach = PLAYER_HIT_RADIUS + item.radius + 4;
            if (dx * dx + dy * dy <= reach * reach) {
              item.collected = true;
              bonusCounts[item.def.id] = (bonusCounts[item.def.id] || 0) + 1;
              spawnParticles(item.x, item.y, 12, item.def.color, 1.15);
              spawnParticles(item.x, item.y, 6, '#ffffff', 0.9);
              addScore(item.def.points, item.def);
            }
          }

          if (item.collected || item.x < -48) {
            collectibles.splice(i, 1);
          }
        }

        if (player.y + PLAYER_HIT_RADIUS >= PLAYABLE_BOTTOM) {
          player.y = PLAYABLE_BOTTOM - PLAYER_HIT_RADIUS;
          triggerHit();
        }
        return;
      }

      if (state === 'dying') {
        stateTimer += dt;
        player.vy = Math.min(MAX_FALL_SPEED * 1.1, player.vy + GRAVITY * dt);
        player.y += player.vy * dt;
        player.rotation = Math.min(1.45, player.rotation + dt * 5.2);

        if (player.y + PLAYER_HIT_RADIUS >= PLAYABLE_BOTTOM) {
          player.y = PLAYABLE_BOTTOM - PLAYER_HIT_RADIUS;
          player.vy = 0;
          if (stateTimer >= 0.42) {
            finishGameOver();
          }
        }
      }
    }

    /**
     * Silindirik 3D parlama ve gölge katmanı (her sütunu hacimli yapar)
     */
    function applyCylinderShading(ctx, x, y, w, h) {
      const shade = ctx.createLinearGradient(x, 0, x + w, 0);
      shade.addColorStop(0, 'rgba(15, 23, 42, 0.24)');
      shade.addColorStop(0.22, 'rgba(255, 255, 255, 0.26)');
      shade.addColorStop(0.42, 'rgba(255, 255, 255, 0.06)');
      shade.addColorStop(0.78, 'rgba(15, 23, 42, 0.08)');
      shade.addColorStop(1, 'rgba(15, 23, 42, 0.34)');
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, w, h);
    }

    function drawStar(ctx, cx, cy, r, fill) {
      ctx.save();
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const outerA = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const innerA = outerA + Math.PI / 5;
        const ox = cx + Math.cos(outerA) * r;
        const oy = cy + Math.sin(outerA) * r;
        const ix = cx + Math.cos(innerA) * (r * 0.44);
        const iy = cy + Math.sin(innerA) * (r * 0.44);
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /**
     * ÜST BORU: Resmi CHP, HDP ve İYİ Parti logoları
     */
    function drawTopPartyPipe(ctx, x, height, theme) {
      if (height <= 0) return;

      const capX = x - PIPE_CAP_OVERHANG;
      const capW = PIPE_WIDTH + PIPE_CAP_OVERHANG * 2;
      const capY = height - PIPE_CAP_HEIGHT;

      const palette =
        theme === 'chp'
          ? { body: '#e30613', cap: '#b5040f', label: 'CHP', accent: '#ffffff', cardBg: '#e30613' }
          : theme === 'hdp'
            ? { body: '#7e1974', cap: '#5a1153', label: 'HDP', accent: '#facc15', cardBg: '#ffffff' }
            : { body: '#4bb3e5', cap: '#0284c7', label: 'İYİ PARTİ', accent: '#ffdb00', cardBg: '#4bb3e5' };

      // Gövde dolgusu
      ctx.fillStyle = palette.body;
      ctx.fillRect(x, 0, PIPE_WIDTH, height);
      applyCylinderShading(ctx, x, 0, PIPE_WIDTH, height);

      // Gövde kenar çizgisi
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.6;
      ctx.strokeRect(x, 0, PIPE_WIDTH, height);

      // Resmi parti amblemi (borunun alt kısmında, boşluğun hemen üstünde net ve eksiksiz)
      const availH = capY - 8;
      if (availH >= 34) {
        const boxW = PIPE_WIDTH - 12; // 70px
        const boxH = Math.min(76, availH - 6);
        const boxX = x + (PIPE_WIDTH - boxW) / 2;
        const boxY = Math.max(4, capY - boxH - 6);

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 9);
        ctx.fillStyle = palette.cardBg;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(boxX + 2, boxY + 2, boxW - 4, boxH - 4, 7);
        ctx.clip();

        const logoEntry = PARTY_LOGOS[theme];
        if (logoEntry && logoEntry.ready && logoEntry.img) {
          const img = logoEntry.img;
          const iw = img.naturalWidth || img.width || 100;
          const ih = img.naturalHeight || img.height || 100;
          const innerPad = theme === 'hdp' ? 4 : 2;
          const maxW = boxW - innerPad * 2;
          const maxH = boxH - innerPad * 2;
          const scale = Math.min(maxW / iw, maxH / ih);
          const dw = iw * scale;
          const dh = ih * scale;
          const dx = boxX + (boxW - dw) / 2;
          const dy = boxY + (boxH - dh) / 2;
          ctx.drawImage(img, dx, dy, dw, dh);
        }
        ctx.restore();
        ctx.restore();
      }

      // Başlık (Cap)
      ctx.fillStyle = palette.cap;
      ctx.beginPath();
      ctx.roundRect(capX, capY, capW, PIPE_CAP_HEIGHT, 6);
      ctx.fill();
      applyCylinderShading(ctx, capX, capY, capW, PIPE_CAP_HEIGHT);

      // Başlık üst ince şerit
      ctx.fillStyle = palette.accent;
      ctx.fillRect(capX + 3, capY + 3, capW - 6, 3);

      // Başlık kenar çizgisi
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(capX, capY, capW, PIPE_CAP_HEIGHT, 6);
      ctx.stroke();

      // Parti adı etiketi
      ctx.save();
      ctx.font = '900 12px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeText(palette.label, x + PIPE_WIDTH / 2, capY + PIPE_CAP_HEIGHT / 2 + 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(palette.label, x + PIPE_WIDTH / 2, capY + PIPE_CAP_HEIGHT / 2 + 2);
      ctx.restore();
    }

    /**
     * ALT BORU: ABD, Almanya, Fransa bayrakları
     */
    function drawBottomFlagPipe(ctx, x, y, height, theme) {
      if (height <= 0) return;

      const capX = x - PIPE_CAP_OVERHANG;
      const capW = PIPE_WIDTH + PIPE_CAP_OVERHANG * 2;
      const bodyY = y + PIPE_CAP_HEIGHT;
      const bodyH = Math.max(0, height - PIPE_CAP_HEIGHT);

      // Gövde bayrak deseni (kırpılmış alan)
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, PIPE_WIDTH, height);
      ctx.clip();

      if (theme === 'usa') {
        // ABD: Yatay kırmızı-beyaz şeritler + üst kısımda yıldızlı lacivert kanton
        const stripeH = 12;
        for (let sy = y; sy < y + height + stripeH; sy += stripeH) {
          const idx = Math.floor((sy - y) / stripeH);
          ctx.fillStyle = idx % 2 === 0 ? '#dc2626' : '#ffffff';
          ctx.fillRect(x, sy, PIPE_WIDTH, stripeH);
        }
        // Yıldızlı lacivert alan (başlığın hemen altında sol/tam üst blok)
        const cantonH = Math.min(54, bodyH);
        if (cantonH > 12) {
          ctx.fillStyle = '#1e3a8a';
          ctx.fillRect(x, bodyY, PIPE_WIDTH * 0.56, cantonH);
          for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
              const sx = x + 7 + col * 14;
              const sy = bodyY + 10 + row * 16;
              if (sy < bodyY + cantonH - 4) {
                drawStar(ctx, sx, sy, 4.1, '#ffffff');
              }
            }
          }
        }
      } else if (theme === 'germany') {
        // Almanya: Siyah - Kırmızı - Altın Sarısı yatay bayrak şeritleri (tekrarlı & net)
        const bandH = Math.max(28, Math.min(48, bodyH / 3));
        const colors = ['#111827', '#dc2626', '#facc15'];
        for (let sy = bodyY; sy < y + height + bandH; sy += bandH) {
          const idx = Math.floor((sy - bodyY) / bandH) % 3;
          ctx.fillStyle = colors[idx];
          ctx.fillRect(x, sy, PIPE_WIDTH, bandH + 1);
        }
      } else {
        // Fransa: Mavi - Beyaz - Kırmızı dikey üç renkli şeritler
        const w3 = PIPE_WIDTH / 3;
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(x, y, w3 + 0.5, height);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + w3, y, w3 + 0.5, height);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(x + w3 * 2, y, w3 + 0.5, height);
      }

      applyCylinderShading(ctx, x, y, PIPE_WIDTH, height);
      ctx.restore();

      // Gövde kenar çizgisi
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.6;
      ctx.strokeRect(x, y, PIPE_WIDTH, height);

      // Başlık (Cap) — ilgili ülke bayrak renkleriyle
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(capX, y, capW, PIPE_CAP_HEIGHT, 6);
      ctx.clip();

      if (theme === 'usa') {
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(capX, y, capW, PIPE_CAP_HEIGHT);
        drawStar(ctx, capX + 12, y + 10, 4.2, '#ffffff');
        drawStar(ctx, capX + capW - 12, y + 10, 4.2, '#ffffff');
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(capX, y + PIPE_CAP_HEIGHT - 5, capW, 5);
      } else if (theme === 'germany') {
        const bh = PIPE_CAP_HEIGHT / 3;
        ctx.fillStyle = '#111827';
        ctx.fillRect(capX, y, capW, bh + 0.5);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(capX, y + bh, capW, bh + 0.5);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(capX, y + bh * 2, capW, bh + 0.5);
      } else {
        const cw = capW / 3;
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(capX, y, cw + 0.5, PIPE_CAP_HEIGHT);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(capX + cw, y, cw + 0.5, PIPE_CAP_HEIGHT);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(capX + cw * 2, y, cw + 0.5, PIPE_CAP_HEIGHT);
      }

      applyCylinderShading(ctx, capX, y, capW, PIPE_CAP_HEIGHT);
      ctx.restore();

      // Başlık kenar çizgisi
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(capX, y, capW, PIPE_CAP_HEIGHT, 6);
      ctx.stroke();

      // Ülke etiketi
      const label = theme === 'usa' ? 'ABD' : theme === 'germany' ? 'ALMANYA' : 'FRANSA';
      ctx.save();
      ctx.font = '900 12px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeText(label, x + PIPE_WIDTH / 2, y + PIPE_CAP_HEIGHT / 2 + 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, x + PIPE_WIDTH / 2, y + PIPE_CAP_HEIGHT / 2 + 1);
      ctx.restore();
    }

    /**
     * Toplanabilir Bonus Çizimleri: Çay, TOGG, Köprü, Otoyol
     */
    function drawCollectibleHalo(ctx, color) {
      const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 29);
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      glow.addColorStop(0.55, color);
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 29, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawTeaIcon(ctx, item) {
      drawCollectibleHalo(ctx, 'rgba(251, 191, 36, 0.36)');

      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 13, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-9, -12);
      ctx.bezierCurveTo(-7, -3, -6, 0, -10, 8);
      ctx.quadraticCurveTo(-10, 13, 0, 13);
      ctx.quadraticCurveTo(10, 13, 10, 8);
      ctx.bezierCurveTo(6, 0, 7, -3, 9, -12);
      ctx.closePath();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
      ctx.fill();

      ctx.save();
      ctx.clip();
      const teaGrad = ctx.createLinearGradient(0, -6, 0, 13);
      teaGrad.addColorStop(0, '#dc2626');
      teaGrad.addColorStop(0.55, '#b91c1c');
      teaGrad.addColorStop(1, '#7c2d12');
      ctx.fillStyle = teaGrad;
      ctx.fillRect(-12, -6, 24, 20);
      ctx.fillStyle = 'rgba(254, 215, 170, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, -6, 8, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      for (let s = -1; s <= 1; s += 2) {
        const wave = Math.sin(time * 5 + item.bobOffset + s) * 2.2;
        ctx.beginPath();
        ctx.moveTo(s * 3.5, -15);
        ctx.quadraticCurveTo(s * 3.5 + wave, -20, s * 3.5 - wave, -24);
        ctx.stroke();
      }
    }

    function drawToggIcon(ctx) {
      drawCollectibleHalo(ctx, 'rgba(56, 189, 248, 0.42)');

      // Parlak madalyon arka plan
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#38bdf8';
      ctx.stroke();

      // TOGG T10X SUV ön görünüm (Anadolu Kırmızısı)
      // Tekerlekler
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(-14.5, 5, 5.2, 6, 1.5);
      ctx.roundRect(9.3, 5, 5.2, 6, 1.5);
      ctx.fill();

      // Üst kabin & ön cam
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-11, -2);
      ctx.lineTo(-8, -10.5);
      ctx.lineTo(8, -10.5);
      ctx.lineTo(11, -2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.moveTo(-8.8, -2.5);
      ctx.lineTo(-6.6, -8.5);
      ctx.lineTo(6.6, -8.5);
      ctx.lineTo(8.8, -2.5);
      ctx.closePath();
      ctx.fill();

      // Gövde alt tampon
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.roundRect(-15, -2.5, 30, 10.5, 3.5);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Siyah ön ızgara + ikonik beyaz LED farlar + ortada Togg logosu
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-9, 0.2, 18, 4.5, 1.6);
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-13.5, 0.5, 4.2, 2.6);
      ctx.fillRect(9.3, 0.5, 4.2, 2.6);

      // Lale/ok Togg amblemi
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-2.2, 2.4);
      ctx.lineTo(0, 0.8);
      ctx.lineTo(2.2, 2.4);
      ctx.lineTo(0, 4.0);
      ctx.closePath();
      ctx.fill();

      // Alt TOGG etiketi
      ctx.font = '900 7px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e0f2fe';
      ctx.fillText('TOGG', 0, 16.5);
    }

    function drawBridgeIcon(ctx) {
      drawCollectibleHalo(ctx, 'rgba(251, 146, 60, 0.42)');

      // Dairesel altın-kırmızı madalyon
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      const sky = ctx.createLinearGradient(0, -20, 0, 20);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(0.65, '#38bdf8');
      sky.addColorStop(0.66, '#1d4ed8');
      sky.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = sky;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#fbbf24';
      ctx.stroke();

      // Çanakkale / Osmangazi tarzı ikiz kırmızı kuleler
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-10.5, -12, 3.2, 21);
      ctx.fillRect(7.3, -12, 3.2, 21);

      // Asma kablolar (altın sarısı)
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-18, 4);
      ctx.quadraticCurveTo(-13, -4, -9, -11);
      ctx.quadraticCurveTo(0, 3, 9, -11);
      ctx.quadraticCurveTo(13, -4, 18, 4);
      ctx.stroke();

      // Köprü yolu
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-18, 4, 36, 3);

      // Etiket
      ctx.font = '900 7px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef9c3';
      ctx.fillText('KÖPRÜ', 0, 16.5);
    }

    function drawHighwayIcon(ctx) {
      drawCollectibleHalo(ctx, 'rgba(74, 222, 128, 0.42)');

      // Yeşil Türk otoyol tabelası temalı madalyon
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fillStyle = '#15803d';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Perspektif asfalt otoyol
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(-4.5, -14);
      ctx.lineTo(4.5, -14);
      ctx.lineTo(13.5, 8);
      ctx.lineTo(-13.5, 8);
      ctx.closePath();
      ctx.fill();

      // Kenar beyaz çizgiler
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, -13);
      ctx.lineTo(-11.8, 7.5);
      ctx.moveTo(4, -13);
      ctx.lineTo(11.8, 7.5);
      ctx.stroke();

      // Ortadaki sarı kesikli şerit çizgisi
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([3.2, 2.8]);
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(0, 7.5);
      ctx.stroke();
      ctx.setLineDash([]);

      // Etiket
      ctx.font = '900 6.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('OTOYOL', 0, 15.2);
    }

    function drawCollectible(ctx, item) {
      ctx.save();
      ctx.translate(item.x, item.y);
      const id = item.def.id;
      if (id === 'tea') drawTeaIcon(ctx, item);
      else if (id === 'togg') drawToggIcon(ctx);
      else if (id === 'bridge') drawBridgeIcon(ctx);
      else drawHighwayIcon(ctx);
      ctx.restore();
    }

    function render() {
      ctx.save();
      ctx.scale(dpr, dpr);

      if (shakeTime > 0) {
        const mag = shakeIntensity * (shakeTime / 0.28);
        const sx = (Math.random() - 0.5) * mag * 2;
        const sy = (Math.random() - 0.5) * mag * 2;
        ctx.translate(sx, sy);
      }

      // 1) Gökyüzü, Türkiye silueti ve Boğaz
      bg.drawSkyAndScenery(ctx);

      // 2) Borular (Üst: Parti logoları, Alt: Ülke bayrakları)
      pipes.forEach((pipe) => {
        drawTopPartyPipe(ctx, pipe.x, pipe.gapTop, pipe.topTheme);
        drawBottomFlagPipe(
          ctx,
          pipe.x,
          pipe.gapBottom,
          PLAYABLE_BOTTOM - pipe.gapBottom,
          pipe.bottomTheme
        );
      });

      // 3) Bonus nesneler (Çay, TOGG, Köprü, Otoyol)
      collectibles.forEach((item) => {
        if (!item.collected) {
          drawCollectible(ctx, item);
        }
      });

      // 4) Zemin
      bg.drawGround(ctx);

      // 5) Parçacıklar
      particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // 6) Oyuncu (Uçan siyasetçi kafası)
      if (state !== 'menu') {
        let mood = 'fly';
        if (state === 'dying' || state === 'gameover') mood = 'bonk';
        else if (player.happyTimer > 0) mood = 'happy';
        else if (player.flapTimer > 0) mood = 'flap';

        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.rotate(player.rotation);
        App.Characters.drawSprite(ctx, character, {
          scale: PLAYER_SCALE,
          wingAngle: player.wingPhase,
          mood,
          lookY: player.vy / 380,
          time,
        });
        ctx.restore();
      }

      // 7) Yüzen puan yazıları
      popups.forEach((pop) => {
        const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '900 19px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      });

      // 8) Çarpışma parlaması
      if (flashAlpha > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      }

      ctx.restore();
    }

    function loop(timestamp) {
      if (!lastTimestamp) lastTimestamp = timestamp;
      const dt = Math.min(0.05, Math.max(0.001, (timestamp - lastTimestamp) / 1000));
      lastTimestamp = timestamp;

      update(dt);
      render();
      global.requestAnimationFrame(loop);
    }

    function startLoop() {
      lastTimestamp = performance.now();
      global.requestAnimationFrame(loop);
    }

    return {
      startLoop,
      enterMenu,
      startReady,
      flap,
      togglePause,
      setCharacter,
      getCharacter,
      getState,
      getGlobalBest,
      getCharBest,
      canQuickRestart,
    };
  }

  App.Game = {
    create: createGame,
  };
})(window);
