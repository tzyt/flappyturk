(function (global) {
  'use strict';

  const App = (global.TurkiyeyiUcur = global.TurkiyeyiUcur || {});
  const SELECTED_CHAR_KEY = 'turkiyeyi_ucur_selected_char_v1';

  document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    const menuOverlay = document.getElementById('menuOverlay');
    const readyOverlay = document.getElementById('readyOverlay');
    const pauseOverlay = document.getElementById('pauseOverlay');
    const gameOverOverlay = document.getElementById('gameOverOverlay');

    const characterGrid = document.getElementById('characterGrid');
    const menuGlobalBest = document.getElementById('menuGlobalBest');
    const menuSelectedBestLabel = document.getElementById('menuSelectedBestLabel');
    const menuSelectedBest = document.getElementById('menuSelectedBest');

    const voiceBubble = document.getElementById('voiceBubble');
    const voiceSpeaker = document.getElementById('voiceSpeaker');
    const voiceText = document.getElementById('voiceText');

    const pipeQuoteBanner = document.getElementById('pipeQuoteBanner');
    const pipeQuoteAuthor = document.getElementById('pipeQuoteAuthor');
    const pipeQuoteText = document.getElementById('pipeQuoteText');

    const hudCharPill = document.getElementById('hudCharPill');
    const hudCharMini = document.getElementById('hudCharMini');
    const hudCharName = document.getElementById('hudCharName');
    const hudPhaseBadge = document.getElementById('hudPhaseBadge');
    const hudScoreWrap = document.getElementById('hudScoreWrap');
    const hudScore = document.getElementById('hudScore');
    const hudBestInline = document.getElementById('hudBestInline');

    const btnSound = document.getElementById('btnSound');
    const soundIcon = document.getElementById('soundIcon');
    const btnPause = document.getElementById('btnPause');
    const btnStart = document.getElementById('btnStart');
    const btnResume = document.getElementById('btnResume');
    const btnPauseMenu = document.getElementById('btnPauseMenu');
    const btnRestart = document.getElementById('btnRestart');
    const btnChangeChar = document.getElementById('btnChangeChar');

    const newRecordBadge = document.getElementById('newRecordBadge');
    const gameOverQuip = document.getElementById('gameOverQuip');
    const medalEmoji = document.getElementById('medalEmoji');
    const medalName = document.getElementById('medalName');
    const finalScore = document.getElementById('finalScore');
    const finalCharBestLabel = document.getElementById('finalCharBestLabel');
    const finalCharBest = document.getElementById('finalCharBest');
    const finalGlobalBest = document.getElementById('finalGlobalBest');
    const finalBonuses = document.getElementById('finalBonuses');

    const photoFileInput = document.getElementById('photoFileInput');
    const voiceFileInput = document.getElementById('voiceFileInput');
    const bgmFileInput = document.getElementById('bgmFileInput');
    const bgmLabel = document.getElementById('bgmLabel');
    const bgmPills = document.getElementById('bgmPills');
    const btnPickBgm = document.getElementById('btnPickBgm');
    const btnResetBgm = document.getElementById('btnResetBgm');
    const btnInstallPwa = document.getElementById('btnInstallPwa');

    let selectedCharId = 'rte';
    try {
      const saved = global.localStorage.getItem(SELECTED_CHAR_KEY);
      if (saved && App.Characters.list.some((c) => c.id === saved)) {
        selectedCharId = saved;
      }
    } catch (_) {
      // yoksay
    }

    let uploadTargetCharId = null;
    let voiceTargetCharId = null;
    let voiceBubbleTimer = null;
    let pipeQuoteTimer = null;

    function hidePipeQuote() {
      if (pipeQuoteTimer) {
        clearTimeout(pipeQuoteTimer);
        pipeQuoteTimer = null;
      }
      pipeQuoteBanner.hidden = true;
    }

    function showPipeQuote(quote, charDef) {
      pipeQuoteAuthor.textContent = charDef.shortName;
      pipeQuoteAuthor.style.background = charDef.accentColor || '#fbbf24';
      pipeQuoteText.textContent = `“${quote}”`;
      pipeQuoteBanner.hidden = false;

      // Her boruda yeniden pop animasyonu
      pipeQuoteBanner.style.animation = 'none';
      void pipeQuoteBanner.offsetWidth;
      pipeQuoteBanner.style.animation = '';

      if (pipeQuoteTimer) clearTimeout(pipeQuoteTimer);
      pipeQuoteTimer = setTimeout(() => {
        pipeQuoteBanner.hidden = true;
      }, 2400);
    }

    function showVoiceBubble(charDef, result) {
      if (!result || !result.text) return;
      voiceSpeaker.textContent = `${charDef.shortName}:`;
      voiceText.textContent = `“${result.text}”`;
      voiceBubble.hidden = false;

      // Animasyonu yeniden tetikle
      voiceBubble.style.animation = 'none';
      void voiceBubble.offsetWidth;
      voiceBubble.style.animation = '';

      if (voiceBubbleTimer) clearTimeout(voiceBubbleTimer);
      voiceBubbleTimer = setTimeout(() => {
        voiceBubble.hidden = true;
      }, 4200);
    }

    function triggerCharacterVoice(charId) {
      const charDef = App.Characters.getById(charId);
      const res = App.Audio.speakCharacter(charDef);
      showVoiceBubble(charDef, res);
    }

    function formatBonusSummary(counts) {
      const c = counts || {};
      const parts = [];
      if (c.tea) parts.push(`${c.tea}🍵`);
      if (c.togg) parts.push(`${c.togg}🚗`);
      if (c.bridge) parts.push(`${c.bridge}🌉`);
      if (c.highway) parts.push(`${c.highway}🛣️`);
      return parts.length ? parts.join(' ') : '0 🍵';
    }

    const game = App.Game.create(canvas, {
      onScoreChange(newScore, animate) {
        hudScore.textContent = String(newScore);
        const charBest = Math.max(game.getCharBest(selectedCharId), newScore);
        hudBestInline.textContent = `Rekor: ${charBest}`;
        if (animate) {
          hudScore.classList.remove('pop');
          void hudScore.offsetWidth;
          hudScore.classList.add('pop');
          setTimeout(() => hudScore.classList.remove('pop'), 150);
        }
      },
      onPhaseChange(label) {
        hudPhaseBadge.textContent = label;
      },
      onPipeQuote(quote, charDef, quoteIndex) {
        showPipeQuote(quote, charDef);
        App.Audio.playPipeVecize(charDef, quoteIndex);
      },
      onStateChange(nextState) {
        menuOverlay.hidden = nextState !== 'menu';
        readyOverlay.hidden = nextState !== 'ready';
        pauseOverlay.hidden = nextState !== 'paused';
        gameOverOverlay.hidden = nextState !== 'gameover';

        if (nextState !== 'playing') {
          hidePipeQuote();
        }

        const showHudScore =
          nextState === 'ready' ||
          nextState === 'playing' ||
          nextState === 'paused' ||
          nextState === 'dying';
        hudScoreWrap.classList.toggle('visible', showHudScore);

        btnPause.hidden = !(nextState === 'playing' || nextState === 'paused');
        btnPause.innerHTML = nextState === 'paused' ? '<span>▶️</span>' : '<span>⏸️</span>';

        if (nextState === 'menu') {
          refreshMenuStats();
          renderCharacterCards();
        }
      },
      onGameOver(summary) {
        newRecordBadge.hidden = !summary.isNewRecord || summary.score === 0;
        gameOverQuip.textContent = summary.quip;
        medalEmoji.textContent = summary.medal.emoji;
        medalName.textContent = summary.medal.name;
        finalScore.textContent = String(summary.score);
        finalCharBestLabel.textContent = `${summary.character.shortName} Rekoru`;
        finalCharBest.textContent = String(summary.charBest);
        finalGlobalBest.textContent = String(summary.globalBest);
        finalBonuses.textContent = formatBonusSummary(summary.bonusCounts);
      },
    });

    function updateSoundUI() {
      const muted = App.Audio.isMuted();
      soundIcon.textContent = muted ? '🔇' : '🔊';
      btnSound.setAttribute('aria-pressed', String(muted));
    }

    function updateBgmUI() {
      const customName = App.Audio.getCustomBgmName();
      const activePreset = App.Audio.getActiveBgmPreset();
      if (customName) {
        bgmLabel.textContent = `🎵 ${customName.replace(/\.[^.]+$/, '')}`;
        btnResetBgm.hidden = false;
      } else {
        bgmLabel.textContent = '🎵 Fon:';
        btnResetBgm.hidden = true;
      }
      if (bgmPills) {
        bgmPills.querySelectorAll('.bgm-pill').forEach((btn) => {
          btn.classList.toggle('active', !customName && btn.dataset.bgm === activePreset);
        });
      }
    }

    function drawPreviewOnCanvas(targetCanvas, charDef, scale, showWings) {
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const cssW = targetCanvas.clientWidth || targetCanvas.width;
      const cssH = targetCanvas.clientHeight || targetCanvas.height;
      targetCanvas.width = Math.round(cssW * dpr);
      targetCanvas.height = Math.round(cssH * dpr);

      const cctx = targetCanvas.getContext('2d');
      cctx.save();
      cctx.scale(dpr, dpr);
      cctx.clearRect(0, 0, cssW, cssH);
      cctx.translate(cssW / 2, cssH / 2 + 2);
      App.Characters.drawSprite(cctx, charDef, {
        scale,
        wingAngle: -0.18,
        showWings,
        mood: 'fly',
        time: 0.4,
      });
      cctx.restore();
    }

    function refreshHudCharacter() {
      const charDef = App.Characters.getById(selectedCharId);
      hudCharName.textContent = charDef.shortName;
      drawPreviewOnCanvas(hudCharMini, charDef, 0.42, false);
    }

    function refreshMenuStats() {
      const charDef = App.Characters.getById(selectedCharId);
      menuGlobalBest.textContent = String(game.getGlobalBest());
      menuSelectedBestLabel.textContent = `${charDef.shortName} Rekoru`;
      menuSelectedBest.textContent = String(game.getCharBest(charDef.id));
    }

    function selectCharacter(charId, speakNow) {
      selectedCharId = charId;
      game.setCharacter(charId);
      try {
        global.localStorage.setItem(SELECTED_CHAR_KEY, charId);
      } catch (_) {
        // yoksay
      }
      if (speakNow) {
        triggerCharacterVoice(charId);
      }
      refreshHudCharacter();
      refreshMenuStats();

      characterGrid.querySelectorAll('.char-card').forEach((card) => {
        const isSel = card.dataset.charId === selectedCharId;
        card.classList.toggle('selected', isSel);
        card.setAttribute('aria-checked', String(isSel));
      });
    }

    function renderCharacterCards() {
      characterGrid.innerHTML = '';

      App.Characters.list.forEach((charDef) => {
        const isSelected = charDef.id === selectedCharId;
        const hasPhoto = App.Characters.hasCustomImage(charDef.id);
        const voiceCount = App.Audio.getCustomVoiceCount(charDef.id);
        const best = game.getCharBest(charDef.id);

        const card = document.createElement('div');
        card.className = `char-card${isSelected ? ' selected' : ''}`;
        card.dataset.charId = charDef.id;
        card.style.setProperty('--char-accent', charDef.accentColor);
        card.setAttribute('role', 'radio');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-checked', String(isSelected));

        card.innerHTML = `
          <span class="char-selected-tag">SEÇİLİ</span>
          <div class="char-preview-wrap">
            <canvas class="char-preview-canvas" width="116" height="86"></canvas>
          </div>
          <div class="char-name">${charDef.shortName}</div>
          <div class="char-fullname">${charDef.fullName}</div>
          <div class="char-wing-tag">${charDef.badgeTag || ''}</div>
          <div class="char-best-pill">🏆 Rekor: ${best}</div>
          <div class="char-photo-actions">
            <button type="button" class="mini-action-btn btn-upload-photo" title="Özel kafa fotoğrafı yükle">📷 Foto</button>
            ${
              hasPhoto
                ? '<button type="button" class="mini-action-btn danger btn-reset-photo" title="Karikatüre dön">↺</button>'
                : ''
            }
            <button type="button" class="mini-action-btn btn-upload-voice" title="Özel MP3/WAV ses klipleri ekle">${
              voiceCount > 0 ? `🎙️ Ses (${voiceCount})` : '🎙️ Ses'
            }</button>
            ${
              voiceCount > 0
                ? '<button type="button" class="mini-action-btn danger btn-reset-voice" title="Özel sesleri temizle">✕</button>'
                : ''
            }
          </div>
        `;

        card.addEventListener('click', (e) => {
          if (e.target.closest('.char-photo-actions')) return;
          // Kart tıklanınca seç + farklı bir ses/replik çal!
          selectCharacter(charDef.id, true);
        });

        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectCharacter(charDef.id, true);
          }
        });

        const uploadPhotoBtn = card.querySelector('.btn-upload-photo');
        uploadPhotoBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          uploadTargetCharId = charDef.id;
          photoFileInput.value = '';
          photoFileInput.click();
        });

        const resetPhotoBtn = card.querySelector('.btn-reset-photo');
        if (resetPhotoBtn) {
          resetPhotoBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            App.Characters.clearCustomImage(charDef.id);
            App.Audio.playClick();
            renderCharacterCards();
            refreshHudCharacter();
          });
        }

        const uploadVoiceBtn = card.querySelector('.btn-upload-voice');
        uploadVoiceBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          voiceTargetCharId = charDef.id;
          voiceFileInput.value = '';
          voiceFileInput.click();
        });

        const resetVoiceBtn = card.querySelector('.btn-reset-voice');
        if (resetVoiceBtn) {
          resetVoiceBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            App.Audio.clearCustomVoices(charDef.id);
            App.Audio.playClick();
            renderCharacterCards();
          });
        }

        characterGrid.appendChild(card);

        const previewCanvas = card.querySelector('.char-preview-canvas');
        drawPreviewOnCanvas(previewCanvas, charDef, 0.84, true);
      });
    }

    // Özel fotoğraf seçildiğinde
    photoFileInput.addEventListener('change', () => {
      const file = photoFileInput.files && photoFileInput.files[0];
      if (!file || !uploadTargetCharId) return;

      const targetId = uploadTargetCharId;
      App.Characters.setCustomImageFromFile(targetId, file)
        .then(() => {
          App.Audio.playScore();
          selectCharacter(targetId, false);
          renderCharacterCards();
          refreshHudCharacter();
        })
        .catch((err) => {
          global.alert(err.message || 'Görsel yüklenemedi.');
        });
    });

    // Özel ses klipleri (MP3/WAV/OGG) seçildiğinde
    voiceFileInput.addEventListener('change', () => {
      const files = voiceFileInput.files;
      if (!files || !files.length || !voiceTargetCharId) return;

      const targetId = voiceTargetCharId;
      App.Audio.addCustomVoiceFiles(targetId, files)
        .then(() => {
          renderCharacterCards();
          selectCharacter(targetId, true);
        })
        .catch((err) => {
          global.alert(err.message || 'Ses dosyası yüklenemedi.');
        });
    });

    // Yerleşik fon müziği seçicisi (Epik Oryantal / Mehter / Bağlama)
    if (bgmPills) {
      bgmPills.addEventListener('click', (e) => {
        const btn = e.target.closest('.bgm-pill');
        if (!btn) return;
        e.stopPropagation();
        App.Audio.selectBgmPreset(btn.dataset.bgm, true);
        updateBgmUI();
      });
    }

    // Özel fon müziği seçildiğinde (ör. kendi dombra.mp3 dosyan)
    btnPickBgm.addEventListener('click', (e) => {
      e.stopPropagation();
      bgmFileInput.value = '';
      bgmFileInput.click();
    });

    btnResetBgm.addEventListener('click', (e) => {
      e.stopPropagation();
      App.Audio.clearCustomBgm();
      updateBgmUI();
    });

    bgmFileInput.addEventListener('change', () => {
      const file = bgmFileInput.files && bgmFileInput.files[0];
      if (!file) return;
      App.Audio.setCustomBgmFile(file)
        .then(() => {
          updateBgmUI();
        })
        .catch((err) => {
          global.alert(err.message || 'Müzik dosyası yüklenemedi.');
        });
    });

    // HUD'daki karakter rozetine tıklanınca da ses çal
    hudCharPill.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerCharacterVoice(selectedCharId);
    });

    // Buton olayları
    btnSound.addEventListener('click', (e) => {
      e.stopPropagation();
      App.Audio.toggleMute();
      updateSoundUI();
    });

    btnPause.addEventListener('click', (e) => {
      e.stopPropagation();
      App.Audio.playClick();
      game.togglePause();
    });

    btnStart.addEventListener('click', () => {
      App.Audio.unlockAndStartMusic();
      game.startReady();
    });

    btnResume.addEventListener('click', () => {
      App.Audio.playClick();
      game.togglePause();
    });

    btnPauseMenu.addEventListener('click', () => {
      App.Audio.playClick();
      game.enterMenu();
    });

    btnRestart.addEventListener('click', () => {
      App.Audio.playClick();
      game.startReady();
    });

    btnChangeChar.addEventListener('click', () => {
      App.Audio.playClick();
      game.enterMenu();
    });

    // Canvas dokunma / tıklama ile zıplama
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      App.Audio.unlockAndStartMusic();
      const st = game.getState();
      if (st === 'ready' || st === 'playing') {
        game.flap();
      }
    });

    // İlk herhangi bir etkileşimde hafif Türk müziğini başlat
    const unlockOnce = () => {
      App.Audio.unlockAndStartMusic();
    };
    global.addEventListener('pointerdown', unlockOnce, { once: true });
    global.addEventListener('keydown', unlockOnce, { once: true });

    // Klavye kontrolleri
    global.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const code = e.code;
      const st = game.getState();

      if (code === 'KeyM') {
        App.Audio.toggleMute();
        updateSoundUI();
        return;
      }

      if (code === 'KeyP' || code === 'Escape') {
        if (st === 'playing' || st === 'paused') {
          e.preventDefault();
          game.togglePause();
        }
        return;
      }

      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        if (st === 'ready' || st === 'playing') {
          e.preventDefault();
          game.flap();
        } else if (st === 'gameover' && game.canQuickRestart()) {
          e.preventDefault();
          App.Audio.playClick();
          game.startReady();
        }
        return;
      }

      if (code === 'Enter') {
        if (st === 'menu' && document.activeElement === document.body) {
          e.preventDefault();
          App.Audio.playClick();
          game.startReady();
        } else if (st === 'gameover' && game.canQuickRestart()) {
          e.preventDefault();
          App.Audio.playClick();
          game.startReady();
        }
      }
    });

    // PWA Service Worker kaydı & "Uygulamayı Yükle" butonu
    let deferredInstallPrompt = null;

    if ('serviceWorker' in navigator && (global.location.protocol === 'http:' || global.location.protocol === 'https:')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Desteklenmeyen ortamlarda sessizce geç
      });
    }

    global.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (btnInstallPwa) {
        btnInstallPwa.hidden = false;
      }
    });

    global.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      if (btnInstallPwa) {
        btnInstallPwa.hidden = true;
      }
    });

    if (btnInstallPwa) {
      btnInstallPwa.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        deferredInstallPrompt.userChoice
          .catch(() => {})
          .finally(() => {
            deferredInstallPrompt = null;
            btnInstallPwa.hidden = true;
          });
      });
    }

    // Kaydedilmiş özel fotoğraf/ses, yerleşik gerçek kafalar ve vecize seslerini yükle
    updateSoundUI();
    updateBgmUI();
    App.Audio.preloadCharacterVoices(App.Characters.list);
    selectCharacter(selectedCharId, false);
    renderCharacterCards();
    App.Characters.preloadDefaultHeads(() => {
      renderCharacterCards();
      refreshHudCharacter();
    });
    App.Characters.loadStoredCustomImages(() => {
      renderCharacterCards();
      refreshHudCharacter();
    });
    App.Audio.loadStoredCustomVoices(() => {
      renderCharacterCards();
      updateBgmUI();
    });
    game.enterMenu();
    game.startLoop();
  });
})(window);
