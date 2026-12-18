(function (global) {
  'use strict';

  const App = (global.TurkiyeyiUcur = global.TurkiyeyiUcur || {});

  const PHASES = [
    {
      label: '☀️ Sabah',
      skyTop: [34, 155, 232],
      skyMid: [110, 206, 250],
      skyBottom: [215, 244, 255],
      hillFar: [90, 165, 205],
      skyline: [43, 86, 126],
      skylineLit: [255, 240, 180],
      waterTop: [22, 132, 196],
      waterBottom: [14, 96, 154],
      cloudAlpha: 0.88,
      starAlpha: 0,
      nightGlow: 0,
    },
    {
      label: '🌇 Gün Batımı',
      skyTop: [54, 41, 104],
      skyMid: [199, 86, 110],
      skyBottom: [253, 186, 116],
      hillFar: [118, 63, 98],
      skyline: [58, 34, 68],
      skylineLit: [255, 212, 120],
      waterTop: [194, 88, 96],
      waterBottom: [84, 42, 86],
      cloudAlpha: 0.65,
      starAlpha: 0.25,
      nightGlow: 0.45,
    },
    {
      label: '🌙 Gece',
      skyTop: [10, 18, 44],
      skyMid: [22, 39, 82],
      skyBottom: [42, 68, 122],
      hillFar: [24, 42, 78],
      skyline: [14, 24, 52],
      skylineLit: [253, 224, 71],
      waterTop: [16, 36, 76],
      waterBottom: [8, 20, 46],
      cloudAlpha: 0.24,
      starAlpha: 0.95,
      nightGlow: 1,
    },
  ];

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpRgb(c1, c2, t) {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return `rgb(${r}, ${g}, ${b})`;
  }

  function createBackground(width, height, groundHeight) {
    const stars = [];
    for (let i = 0; i < 48; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * (height * 0.52),
        r: 0.8 + Math.random() * 1.6,
        twinkle: Math.random() * Math.PI * 2,
      });
    }

    const clouds = [];
    for (let i = 0; i < 6; i++) {
      clouds.push({
        x: (i / 6) * (width + 140) - 60,
        y: 58 + (i % 3) * 52 + Math.random() * 18,
        scale: 0.65 + (i % 3) * 0.24,
        speed: 10 + (i % 3) * 6,
      });
    }

    const ferries = [
      { x: width * 0.25, dir: 1, speed: 18 },
      { x: width * 0.82, dir: -1, speed: 14 },
    ];

    let groundOffset = 0;
    let skylineOffset = 0;
    let hillOffset = 0;
    let currentPhaseFloat = 0;
    let targetPhaseIndex = 0;
    let time = 0;

    function getPhaseInfo() {
      const idx = Math.round(currentPhaseFloat) % PHASES.length;
      return PHASES[(idx + PHASES.length) % PHASES.length];
    }

    function setScore(score) {
      targetPhaseIndex = Math.floor(Math.max(0, score) / 10) % PHASES.length;
    }

    function update(dt, scrollSpeed) {
      time += dt;

      // Faz geçişini yumuşat
      let diff = targetPhaseIndex - (currentPhaseFloat % PHASES.length);
      if (diff < -1.5) diff += PHASES.length;
      if (diff > 1.5) diff -= PHASES.length;
      currentPhaseFloat += diff * Math.min(1, dt * 1.6);
      if (currentPhaseFloat < 0) currentPhaseFloat += PHASES.length;

      groundOffset = (groundOffset + scrollSpeed * dt) % 48;
      skylineOffset = (skylineOffset + scrollSpeed * 0.22 * dt) % 640;
      hillOffset = (hillOffset + scrollSpeed * 0.09 * dt) % 480;

      clouds.forEach((c) => {
        c.x -= (c.speed + scrollSpeed * 0.05) * dt;
        if (c.x < -110) {
          c.x = width + 90;
          c.y = 54 + Math.random() * 130;
        }
      });

      ferries.forEach((f) => {
        f.x += f.dir * f.speed * dt;
        if (f.dir > 0 && f.x > width + 60) f.x = -60;
        if (f.dir < 0 && f.x < -60) f.x = width + 60;
      });
    }

    function samplePalette() {
      const wrapped = ((currentPhaseFloat % PHASES.length) + PHASES.length) % PHASES.length;
      const i0 = Math.floor(wrapped);
      const i1 = (i0 + 1) % PHASES.length;
      const t = wrapped - i0;
      const p0 = PHASES[i0];
      const p1 = PHASES[i1];

      return {
        skyTop: lerpRgb(p0.skyTop, p1.skyTop, t),
        skyMid: lerpRgb(p0.skyMid, p1.skyMid, t),
        skyBottom: lerpRgb(p0.skyBottom, p1.skyBottom, t),
        hillFar: lerpRgb(p0.hillFar, p1.hillFar, t),
        skyline: lerpRgb(p0.skyline, p1.skyline, t),
        skylineLit: lerpRgb(p0.skylineLit, p1.skylineLit, t),
        waterTop: lerpRgb(p0.waterTop, p1.waterTop, t),
        waterBottom: lerpRgb(p0.waterBottom, p1.waterBottom, t),
        cloudAlpha: lerp(p0.cloudAlpha, p1.cloudAlpha, t),
        starAlpha: lerp(p0.starAlpha, p1.starAlpha, t),
        nightGlow: lerp(p0.nightGlow, p1.nightGlow, t),
      };
    }

    function drawCloud(ctx, x, y, scale, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.arc(22, -6, 26, 0, Math.PI * 2);
      ctx.arc(48, 0, 20, 0, Math.PI * 2);
      ctx.arc(24, 10, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    /**
     * 640px tekrarlı Türkiye silueti (Boğaz Köprüsü, Galata Kulesi, Atakule, Kız Kulesi, şehir binaları)
     */
    function drawSkylineTile(ctx, startX, waterY, pal) {
      ctx.save();
      ctx.translate(startX, waterY);
      ctx.fillStyle = pal.skyline;

      // 1) Sol binalar
      ctx.fillRect(8, -52, 26, 52);
      ctx.fillRect(38, -74, 24, 74);
      ctx.fillRect(66, -44, 30, 44);

      // 2) Galata Kulesi (x ~ 124)
      ctx.fillRect(112, -108, 24, 108);
      // Balkon çıkıntısı
      ctx.fillRect(108, -113, 32, 6);
      // Koni çatı
      ctx.beginPath();
      ctx.moveTo(109, -113);
      ctx.lineTo(124, -148);
      ctx.lineTo(139, -113);
      ctx.closePath();
      ctx.fill();
      // Alem
      ctx.fillRect(123, -158, 2, 12);

      // Ara yapılar ve kubbe silueti
      ctx.fillRect(148, -48, 28, 48);
      ctx.beginPath();
      ctx.arc(198, -48, 22, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(176, -48, 44, 48);
      // İnce kuleler
      ctx.fillRect(171, -94, 5, 94);
      ctx.fillRect(220, -94, 5, 94);

      // 3) Boğaz Köprüsü (x: 242 -> 438)
      // Sol ve sağ ayaklar
      ctx.fillRect(274, -124, 10, 124);
      ctx.fillRect(396, -124, 10, 124);
      // Ayak üst birleştirme kirişleri
      ctx.fillRect(272, -100, 14, 4);
      ctx.fillRect(272, -70, 14, 4);
      ctx.fillRect(394, -100, 14, 4);
      ctx.fillRect(394, -70, 14, 4);
      // Köprü tabliyesi
      ctx.fillRect(236, -40, 208, 8);

      // Askı kabloları
      ctx.save();
      ctx.strokeStyle = pal.nightGlow > 0.35 ? `rgba(248, 113, 113, ${0.4 + pal.nightGlow * 0.55})` : pal.skyline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(236, -40);
      ctx.quadraticCurveTo(258, -82, 279, -122);
      ctx.quadraticCurveTo(340, -48, 401, -122);
      ctx.quadraticCurveTo(422, -82, 444, -40);
      ctx.stroke();

      // Dikey halatlar
      ctx.lineWidth = 1;
      ctx.strokeStyle = pal.nightGlow > 0.35 ? `rgba(254, 240, 138, ${0.25 + pal.nightGlow * 0.45})` : pal.skyline;
      for (let bx = 290; bx <= 390; bx += 14) {
        const u = (bx - 340) / 61;
        const cableY = -85 - u * u * 35;
        ctx.beginPath();
        ctx.moveTo(bx, -40);
        ctx.lineTo(bx, cableY);
        ctx.stroke();
      }
      ctx.restore();

      // 4) Atakule (Ankara) (x ~ 496)
      ctx.fillRect(489, -108, 14, 108);
      // Döner kule kafası
      ctx.beginPath();
      ctx.ellipse(496, -114, 22, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Kubbe ve anten
      ctx.beginPath();
      ctx.arc(496, -121, 13, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(495, -148, 2, 24);

      // 5) Sağ şehir binaları ve Kız Kulesi
      ctx.fillRect(532, -56, 26, 56);
      ctx.fillRect(562, -78, 24, 78);
      // Küçük Kız Kulesi adacığı
      ctx.fillRect(598, -28, 30, 28);
      ctx.fillRect(608, -54, 10, 28);
      ctx.beginPath();
      ctx.moveTo(606, -54);
      ctx.lineTo(613, -68);
      ctx.lineTo(620, -54);
      ctx.closePath();
      ctx.fill();

      // Gece/Gün batımı ışıklı pencereler ve köprü ışıkları
      if (pal.nightGlow > 0.12) {
        ctx.fillStyle = pal.skylineLit;
        ctx.globalAlpha = pal.nightGlow * 0.85;

        // Galata kulesi pencereleri
        for (let wy = -98; wy <= -30; wy += 16) {
          ctx.fillRect(118, wy, 3, 5);
          ctx.fillRect(127, wy, 3, 5);
        }
        // Atakule ışıklı kuşak
        ctx.fillRect(479, -115, 34, 3);

        // Bina pencereleri
        const winCoords = [
          [14, -44], [22, -44], [14, -30], [22, -30],
          [44, -64], [52, -64], [44, -48], [52, -32],
          [538, -46], [546, -46], [568, -68], [576, -52], [568, -36],
        ];
        winCoords.forEach(([wx, wy]) => ctx.fillRect(wx, wy, 4, 5));

        // Köprü yol ışıkları
        for (let lx = 242; lx <= 438; lx += 16) {
          ctx.fillRect(lx, -43, 4, 2);
        }
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    function drawFerry(ctx, x, y, dir, nightGlow) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(dir, 1);

      // Gövde
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(20, 0);
      ctx.lineTo(15, 7);
      ctx.lineTo(-15, 7);
      ctx.closePath();
      ctx.fill();

      // Kırmızı şerit
      ctx.fillStyle = '#e30a17';
      ctx.fillRect(-15, 3, 31, 2);

      // Üst güverte ve sarı baca
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-10, -5, 20, 5);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-2, -11, 5, 6);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-2, -11, 5, 2);

      // Gece pencere parıltısı
      if (nightGlow > 0.2) {
        ctx.fillStyle = `rgba(254, 240, 138, ${nightGlow})`;
        ctx.fillRect(-7, -3, 14, 2);
      }

      ctx.restore();
    }

    function drawSkyAndScenery(ctx) {
      const pal = samplePalette();
      const groundY = height - groundHeight;
      const waterH = 54;
      const waterY = groundY - waterH;

      // 1) Gökyüzü gradyanı
      const skyGrad = ctx.createLinearGradient(0, 0, 0, waterY);
      skyGrad.addColorStop(0, pal.skyTop);
      skyGrad.addColorStop(0.58, pal.skyMid);
      skyGrad.addColorStop(1, pal.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, groundY);

      // 2) Yıldızlar
      if (pal.starAlpha > 0.02) {
        stars.forEach((s) => {
          const a = pal.starAlpha * (0.55 + 0.45 * Math.sin(time * 2.4 + s.twinkle));
          ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // 3) Güneş veya Hilal Ay
      const sunAlpha = Math.max(0, 1 - pal.nightGlow * 1.3);
      if (sunAlpha > 0.02) {
        const sunX = width * 0.78;
        const sunY = lerp(110, waterY - 85, pal.nightGlow * 2);
        ctx.save();
        ctx.globalAlpha = sunAlpha;
        const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 72);
        halo.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        halo.addColorStop(0.45, 'rgba(253, 186, 116, 0.35)');
        halo.addColorStop(1, 'rgba(253, 186, 116, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 72, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (pal.nightGlow > 0.25) {
        const moonX = width * 0.78;
        const moonY = 104;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (pal.nightGlow - 0.25) / 0.75);
        // Parlak hilal (ay-yıldız esintisi!)
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(moonX, moonY, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.skyTop;
        ctx.beginPath();
        ctx.arc(moonX + 8, moonY - 3, 19, 0, Math.PI * 2);
        ctx.fill();

        // Küçük parlak yıldız
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
          const sx = moonX + 26 + Math.cos(a) * 6.5;
          const sy = moonY - 2 + Math.sin(a) * 6.5;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 4) Bulutlar
      clouds.forEach((c) => drawCloud(ctx, c.x, c.y, c.scale, pal.cloudAlpha));

      // 5) Uzak Anadolu tepeleri
      ctx.fillStyle = pal.hillFar;
      for (let tile = -1; tile <= 1; tile++) {
        const ox = tile * 480 - hillOffset;
        ctx.beginPath();
        ctx.moveTo(ox, waterY);
        ctx.quadraticCurveTo(ox + 90, waterY - 82, ox + 190, waterY - 36);
        ctx.quadraticCurveTo(ox + 300, waterY - 98, ox + 400, waterY - 40);
        ctx.quadraticCurveTo(ox + 450, waterY - 58, ox + 480, waterY);
        ctx.closePath();
        ctx.fill();
      }

      // 6) Türkiye şehir silueti (paralaks)
      for (let tile = 0; tile <= 1; tile++) {
        drawSkylineTile(ctx, tile * 640 - skylineOffset, waterY + 2, pal);
      }

      // 7) Boğaz suları
      const waterGrad = ctx.createLinearGradient(0, waterY, 0, groundY);
      waterGrad.addColorStop(0, pal.waterTop);
      waterGrad.addColorStop(1, pal.waterBottom);
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, waterY, width, waterH);

      // Su parıltı çizgileri
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      for (let i = 0; i < 10; i++) {
        const wy = waterY + 9 + (i % 4) * 11;
        const wx = ((i * 63 + time * 18) % (width + 60)) - 30;
        ctx.fillRect(wx, wy, 24 + (i % 3) * 10, 2);
      }

      // Boğaz vapurları
      ferries.forEach((f, idx) => {
        drawFerry(ctx, f.x, waterY + 18 + idx * 14, f.dir, pal.nightGlow);
      });
    }

    function drawGround(ctx) {
      const groundY = height - groundHeight;

      // Sahil korkuluğu / kırmızı-beyaz şerit üst kenar
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, groundY - 3, width, 3);

      // Üst çimen/turkuaz sahil bandı
      const topStrip = ctx.createLinearGradient(0, groundY, 0, groundY + 18);
      topStrip.addColorStop(0, '#14b8a6');
      topStrip.addColorStop(1, '#0f766e');
      ctx.fillStyle = topStrip;
      ctx.fillRect(0, groundY, width, 18);

      // Çapraz akan şeritler (hız hissi verir)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, groundY, width, 18);
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      for (let x = -48; x < width + 64; x += 24) {
        const sx = x - (groundOffset % 24);
        ctx.beginPath();
        ctx.moveTo(sx, groundY + 18);
        ctx.lineTo(sx + 10, groundY);
        ctx.lineTo(sx + 20, groundY);
        ctx.lineTo(sx + 10, groundY + 18);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Alt taş / toprak zemin
      const earthGrad = ctx.createLinearGradient(0, groundY + 18, 0, height);
      earthGrad.addColorStop(0, '#d6b485');
      earthGrad.addColorStop(0.2, '#c29760');
      earthGrad.addColorStop(1, '#8c6239');
      ctx.fillStyle = earthGrad;
      ctx.fillRect(0, groundY + 18, width, groundHeight - 18);

      // İnce ayırıcı gölge çizgisi
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(0, groundY + 18, width, 3);

      // Kayan zemin taş desenleri
      ctx.fillStyle = 'rgba(255, 248, 230, 0.16)';
      for (let x = -48; x < width + 64; x += 48) {
        const bx = x - groundOffset;
        ctx.fillRect(bx + 6, groundY + 28, 28, 12);
        ctx.fillRect(bx + 28, groundY + 48, 28, 12);
        ctx.fillRect(bx + 4, groundY + 68, 24, 10);
      }
    }

    return {
      update,
      setScore,
      getPhaseInfo,
      drawSkyAndScenery,
      drawGround,
    };
  }

  App.Background = {
    create: createBackground,
  };
})(window);
