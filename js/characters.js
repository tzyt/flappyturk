(function (global) {
  'use strict';

  const App = (global.TurkiyeyiUcur = global.TurkiyeyiUcur || {});

  const CUSTOM_IMG_PREFIX = 'turkiyeyi_ucur_custom_img_v1_';

  /**
   * Klasik stilize tüy kanat çizimi (Bahçeli ve standart karakterler için)
   */
  function drawFeatherWing(ctx, x, y, angle, scale, fillColor, tipColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-10, -14, -26, -12, -28, -2);
    ctx.bezierCurveTo(-24, 3, -19, 3, -23, 8);
    ctx.bezierCurveTo(-16, 12, -10, 9, -12, 13);
    ctx.bezierCurveTo(-4, 14, 2, 7, 0, 0);
    ctx.closePath();

    const grad = ctx.createLinearGradient(-28, -10, 0, 10);
    grad.addColorStop(0, tipColor);
    grad.addColorStop(0.38, fillColor);
    grad.addColorStop(1, '#ffffff');

    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#1e293b';
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-6, 1);
    ctx.quadraticCurveTo(-15, -3, -22, -2);
    ctx.moveTo(-5, 5);
    ctx.quadraticCurveTo(-12, 5, -18, 7);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.35)';
    ctx.stroke();

    ctx.restore();
  }

  /**
   * İHA Kanadı çizimi (RTE için Bayraktar/Akıncı esintili taktik İHA kanadı)
   */
  function drawUavWing(ctx, x, y, angle, scale, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle * 0.65);
    ctx.scale(scale, scale);

    // Kanat altı küçük sensör / mühimmat pilonu
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-19, 5, 11, 3.6, 1.8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-11, 5.4, 2.8, 2.8);

    // Ana uzun aerodinamik İHA kanadı
    ctx.beginPath();
    ctx.moveTo(2, -2.5);
    ctx.lineTo(-28, -10.5);
    ctx.lineTo(-34, -14.8);
    ctx.lineTo(-36, -11.6);
    ctx.lineTo(-30, -4);
    ctx.lineTo(-14, 4.6);
    ctx.lineTo(2, 5.5);
    ctx.closePath();

    const wingGrad = ctx.createLinearGradient(-35, -12, 2, 6);
    wingGrad.addColorStop(0, '#f1f5f9');
    wingGrad.addColorStop(0.45, '#cbd5e1');
    wingGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = wingGrad;
    ctx.fill();
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = '#0f172a';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Kırmızı winglet
    ctx.fillStyle = '#e30a17';
    ctx.beginPath();
    ctx.moveTo(-28, -10.5);
    ctx.lineTo(-34, -14.8);
    ctx.lineTo(-36, -11.6);
    ctx.lineTo(-30, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Kırmızı-beyaz Türk havacılık kokartı
    ctx.save();
    ctx.translate(-17.5, -2.8);
    ctx.rotate(0.22);
    ctx.fillStyle = '#e30a17';
    ctx.fillRect(-4.5, -3.2, 9, 6.4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2.6, -1.9, 5.2, 3.8);
    ctx.fillStyle = '#e30a17';
    ctx.fillRect(-1.1, -0.8, 2.2, 1.6);
    ctx.restore();

    // Panel çizgisi
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4, 1.5);
    ctx.lineTo(-26, -5.5);
    ctx.stroke();

    // İtki/hava izi
    const propAlpha = 0.45 + 0.35 * Math.abs(Math.sin((time || 0) * 32));
    ctx.strokeStyle = `rgba(226, 232, 240, ${propAlpha.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-30, 1);
    ctx.lineTo(-38, 2);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Çarpışma sonrası dönen yıldızlar
   */
  function drawDizzyStars(ctx, time) {
    ctx.save();
    ctx.translate(0, -35);
    for (let i = 0; i < 3; i++) {
      const a = time * 5.2 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(a) * 19;
      const sy = Math.sin(a) * 5;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(time * 4 + i);
      ctx.fillStyle = i % 2 === 0 ? '#fbbf24' : '#fef08a';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let p = 0; p < 5; p++) {
        const outerA = (p * 4 * Math.PI) / 5 - Math.PI / 2;
        const px = Math.cos(outerA) * 5;
        const py = Math.sin(outerA) * 5;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * Gerçek dekupe kafa PNG'sini (şeffaf arka planlı) çiz
   */
  function drawRealCutoutHead(ctx, img, state) {
    const drawSize = 62;
    ctx.save();

    // Zıplama / sevinç anında hafif canlı squash-stretch efekti
    if (state.mood === 'flap') {
      ctx.scale(1.04, 0.97);
    } else if (state.mood === 'happy') {
      ctx.scale(1.06, 1.06);
    }

    // Kafa arkasına yumuşak belirgin gölge (gökyüzünde net kontrast)
    ctx.shadowColor = 'rgba(15, 23, 42, 0.55)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 3;

    ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    if (state.mood === 'bonk') {
      // Çarpışma anında kafanın kenarında hafif kırmızı vurgu halkası
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Kullanıcının yüklediği özel fotoğrafı dairesel çerçeveli çiz
   */
  function drawCustomPhotoHead(ctx, charDef, img, state) {
    const r = 26;
    ctx.save();

    ctx.beginPath();
    ctx.arc(0, 0, r + 1, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();

    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const scale = Math.max((r * 2) / iw, (r * 2) / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = charDef.accentColor;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r + 1.8, 0, Math.PI * 2);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    if (state.mood === 'bonk') {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Yedek çizim (gerçek görsel yüklenene kadar)
   */
  function drawFallbackCircle(ctx, charDef) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fillStyle = charDef.accentColor;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(charDef.shortName, 0, 1);
    ctx.restore();
  }

  /**
   * Karakter kayıt listesi (yeni siyasetçi eklemek için diziye nesne ekleyin)
   */
  const CHARACTERS = [
    {
      id: 'rte',
      shortName: 'RTE',
      fullName: 'Recep Tayyip Erdoğan',
      badgeTag: '✈️ İHA Kanatlı',
      defaultHeadSrc: 'assets/heads/rte.png',
      accentColor: '#f59e0b',
      wingType: 'uav',
      wingColor: '#e2e8f0',
      wingTip: '#e30a17',
      particleColor: '#f8fafc',
      voiceProfile: {
        pitch: 0.72,
        rate: 0.94,
        baseFreq: 138,
      },
      voiceLines: [
        'Dünya beşten büyüktür!',
        'Durmak yok, uçmaya devam!',
        'One minute, geçiyoruz!',
        'İHA kanatları tam gaz hazır!',
        'Hayaldi, gerçek oldu!',
      ],
      pipeQuotes: [
        'Dünya beşten büyüktür!',
        'One minute!',
        'Durmak yok, yola devam!',
        'Ey dış güçler!',
        'Hayaldi, gerçek oldu!',
        '400\'ü verin, huzur içinde çözülsün!',
        'Türkiye Yüzyılı başlıyor!',
        'Kıskananlar çatlasın!',
        'Aşk ile koşan yorulmaz!',
        'Ver yetkiyi, gör etkiyi!',
        'Biz bu yola kefenimizle çıktık!',
        'Engelleri aşa aşa geliyoruz!',
      ],
      quips: [
        'İHA kanatlarını toparla, bir tur daha!',
        'Çay molasından sonra yeniden kalkış!',
        'Yeni rekor çok yakın, tekrar dene!',
      ],
    },
    {
      id: 'bahceli',
      shortName: 'Bahçeli',
      fullName: 'Devlet Bahçeli',
      badgeTag: '🪶 Gümüş Kanat',
      defaultHeadSrc: 'assets/heads/bahceli.png',
      accentColor: '#38bdf8',
      wingType: 'feather',
      wingColor: '#f0f9ff',
      wingTip: '#38bdf8',
      particleColor: '#7dd3fc',
      voiceProfile: {
        pitch: 0.82,
        rate: 0.88,
        baseFreq: 162,
      },
      voiceLines: [
        '40 yapar, kırkı geçeriz!',
        'Önce ülkem ve milletim!',
        'Bisküvi değil, püskevit!',
        'Hesabını yaptık, rekor kıracağız!',
        'Kararlı adımlarla hedefe doğru!',
      ],
      pipeQuotes: [
        'Kırk yapar!',
        'Önce ülkem ve milletim!',
        'Bisküvi değil, püskevit!',
        'İki sıfırı at, kırk yapar!',
        'Ne mutlu Türk\'üm diyene!',
        'Bizim hesabımız şaşmaz!',
        'Dava adamı yılmaz!',
        'Vakit tamam, hedef büyük!',
        'Hayırlıysa olsun, değilse olmasın!',
        'Milliyetçi Hareket hazır!',
        'Çaylar taze, hedef yüksek!',
        'Hesap ortada, engel tanımayız!',
      ],
      quips: [
        'Hesabı yeniden yapıp tekrar uç!',
        'Kısa bir püskevit molası, sonra tekrar!',
        '40 yapana kadar devam!',
      ],
    },
  ];

  // Yerleşik gerçek dekupe kafa görselleri (characterId -> HTMLImageElement)
  const defaultImages = Object.create(null);
  // Kullanıcının yüklediği özel görseller (characterId -> HTMLImageElement)
  const customImages = Object.create(null);

  function preloadDefaultHeads(onLoad) {
    CHARACTERS.forEach((c) => {
      if (!c.defaultHeadSrc) return;
      const img = new Image();
      img.onload = function () {
        defaultImages[c.id] = img;
        if (typeof onLoad === 'function') onLoad(c.id);
      };
      img.src = c.defaultHeadSrc;
    });
  }

  function loadStoredCustomImages(onChange) {
    CHARACTERS.forEach((c) => {
      try {
        const dataUrl = global.localStorage.getItem(CUSTOM_IMG_PREFIX + c.id);
        if (dataUrl) {
          const img = new Image();
          img.onload = function () {
            customImages[c.id] = img;
            if (typeof onChange === 'function') onChange(c.id);
          };
          img.src = dataUrl;
        }
      } catch (_) {
        // yoksay
      }
    });
  }

  function hasCustomImage(charId) {
    return Boolean(customImages[charId]);
  }

  function setCustomImageFromFile(charId, file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Lütfen geçerli bir görsel dosyası seçin.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Görsel okunamadı.'));
      reader.onload = () => {
        const rawImg = new Image();
        rawImg.onerror = () => reject(new Error('Görsel yüklenemedi.'));
        rawImg.onload = () => {
          const size = 256;
          const off = document.createElement('canvas');
          off.width = size;
          off.height = size;
          const octx = off.getContext('2d');
          const scale = Math.max(size / rawImg.width, size / rawImg.height);
          const dw = rawImg.width * scale;
          const dh = rawImg.height * scale;
          octx.drawImage(rawImg, (size - dw) / 2, (size - dh) / 2, dw, dh);

          let dataUrl;
          try {
            dataUrl = off.toDataURL('image/png');
            if (dataUrl.length > 180000) {
              dataUrl = off.toDataURL('image/jpeg', 0.85);
            }
          } catch (err) {
            reject(err);
            return;
          }

          const finalImg = new Image();
          finalImg.onload = () => {
            customImages[charId] = finalImg;
            try {
              global.localStorage.setItem(CUSTOM_IMG_PREFIX + charId, dataUrl);
            } catch (_) {
              // oturum boyunca kullan
            }
            resolve(finalImg);
          };
          finalImg.src = dataUrl;
        };
        rawImg.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function clearCustomImage(charId) {
    delete customImages[charId];
    try {
      global.localStorage.removeItem(CUSTOM_IMG_PREFIX + charId);
    } catch (_) {
      // yoksay
    }
  }

  function getCharacterById(id) {
    return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
  }

  function drawCharacterSprite(ctx, charDef, options) {
    const opts = options || {};
    const scale = opts.scale !== undefined ? opts.scale : 1;
    const wingAngle = opts.wingAngle !== undefined ? opts.wingAngle : 0;
    const showWings = opts.showWings !== false;
    const state = {
      mood: opts.mood || 'fly',
      lookY: opts.lookY || 0,
      time: opts.time || 0,
    };

    ctx.save();
    ctx.scale(scale, scale);

    // Kanatlar gerçek kafanın yanlarından simetrik çıkar (yüzü asla kapatmaz)
    if (showWings) {
      // Sağ kanat (arka/sağ yan)
      ctx.save();
      ctx.scale(-1, 1);
      if (charDef.wingType === 'uav') {
        drawUavWing(ctx, -18, 4, -wingAngle * 0.7 - 0.1, 0.88, state.time);
      } else {
        drawFeatherWing(ctx, -19, 3, -wingAngle * 0.85 - 0.15, 0.82, charDef.wingColor, charDef.wingTip);
      }
      ctx.restore();

      // Sol kanat (ana çırpan kanat — yüzün arkasında ama dıştan tam görünür)
      if (charDef.wingType === 'uav') {
        drawUavWing(ctx, -19, 6, wingAngle * 0.75, 0.96, state.time);
      } else {
        drawFeatherWing(ctx, -20, 5, wingAngle, 0.9, charDef.wingColor, charDef.wingTip);
      }
    }

    // Gerçek kafa (önce kullanıcı yüklemesi varsa onu, yoksa resmi dekupe kafayı çiz)
    const customImg = customImages[charDef.id];
    const defaultImg = defaultImages[charDef.id];
    if (customImg) {
      drawCustomPhotoHead(ctx, charDef, customImg, state);
    } else if (defaultImg) {
      drawRealCutoutHead(ctx, defaultImg, state);
    } else {
      drawFallbackCircle(ctx, charDef);
    }

    // Çarpışma yıldızları
    if (state.mood === 'bonk') {
      drawDizzyStars(ctx, state.time);
    }

    ctx.restore();
  }

  App.Characters = {
    list: CHARACTERS,
    getById: getCharacterById,
    drawSprite: drawCharacterSprite,
    preloadDefaultHeads,
    loadStoredCustomImages,
    setCustomImageFromFile,
    clearCustomImage,
    hasCustomImage,
  };
})(window);
