(function (global) {
  'use strict';

  const App = (global.TurkiyeyiUcur = global.TurkiyeyiUcur || {});
  const MUTE_KEY = 'turkiyeyi_ucur_muted_v1';
  const DB_NAME = 'turkiyeyi_ucur_voices_v1';
  const STORE_NAME = 'clips';

  const BGM_PRESETS = [
    { id: 'mehter', label: 'Mehter', src: 'assets/audio/bg_mehter.mp3?v=8', volume: 0.055 },
    { id: 'melodik', label: 'Melodik', src: 'assets/audio/bg_melodik.mp3?v=8', volume: 0.14 },
    { id: 'turku', label: 'Türkü', src: 'assets/audio/bg_turku.mp3?v=8', volume: 0.14 },
  ];
  const BGM_PRESET_KEY = 'turkiyeyi_ucur_bgm_preset_v5';
  const CUSTOM_BGM_KEY = '__custom_bgm__';

  let muted = false;
  let musicStarted = false;
  let bgmAudio = null;
  let activePresetId = 'mehter';
  let customBgmUrl = null;
  let customBgmName = null;
  let activeVoiceAudio = null;
  let duckFadeTimer = null;

  try {
    const savedPreset = global.localStorage.getItem(BGM_PRESET_KEY);
    if (savedPreset && BGM_PRESETS.some((p) => p.id === savedPreset)) {
      activePresetId = savedPreset;
    }
  } catch (_) {
    // yoksay
  }

  function currentPreset() {
    return BGM_PRESETS.find((p) => p.id === activePresetId) || BGM_PRESETS[0];
  }

  function currentPresetSrc() {
    return currentPreset().src;
  }

  function normalBgmVolume() {
    return customBgmUrl ? 0.14 : currentPreset().volume;
  }

  function duckedBgmVolume() {
    return Math.max(0.018, normalBgmVolume() * 0.32);
  }

  // Menü tıklamaları ve özel klipler için sayaçlar
  const menuLineCursor = Object.create(null);
  const customClipCursor = Object.create(null);
  // charId -> Array<{ name, url }>
  const customClips = Object.create(null);
  // Önbelleğe alınmış yerleşik vecize sesleri ("rte_00" -> Audio)
  const preloadedVoices = Object.create(null);

  try {
    muted = global.localStorage.getItem(MUTE_KEY) === '1';
  } catch (_) {
    muted = false;
  }

  function ensureBgm() {
    if (!bgmAudio) {
      bgmAudio = new Audio(customBgmUrl || currentPresetSrc());
      bgmAudio.loop = true;
      bgmAudio.preload = 'auto';
      bgmAudio.volume = normalBgmVolume();
    }
    return bgmAudio;
  }

  function applyBgmSource(newUrl, newName) {
    if (customBgmUrl && customBgmUrl.startsWith('blob:') && customBgmUrl !== newUrl) {
      URL.revokeObjectURL(customBgmUrl);
    }
    customBgmUrl = newUrl || null;
    customBgmName = newName || null;

    const wasPlaying = Boolean(bgmAudio && !bgmAudio.paused);
    if (bgmAudio) {
      try {
        bgmAudio.pause();
      } catch (_) {}
      bgmAudio.src = customBgmUrl || currentPresetSrc();
      bgmAudio.load();
      bgmAudio.volume = activeVoiceAudio ? duckedBgmVolume() : normalBgmVolume();
      if (!muted && (wasPlaying || musicStarted)) {
        bgmAudio.play().catch(() => {});
      }
    }
  }

  function selectBgmPreset(presetId, startNow) {
    if (!BGM_PRESETS.some((p) => p.id === presetId)) return;
    activePresetId = presetId;
    try {
      global.localStorage.setItem(BGM_PRESET_KEY, presetId);
    } catch (_) {}

    // Özel yüklenmiş müzik varsa temizleyip seçilen yerleşik parçaya geç
    if (customBgmUrl) {
      clearCustomBgm();
    } else if (bgmAudio) {
      try {
        bgmAudio.pause();
      } catch (_) {}
      bgmAudio.src = currentPresetSrc();
      bgmAudio.load();
    }

    if (startNow && !muted) {
      musicStarted = true;
      unlockAndStartMusic();
    }
  }

  function getBgmPresets() {
    return BGM_PRESETS;
  }

  function getActiveBgmPreset() {
    return activePresetId;
  }

  function animateBgmVolume(targetVol, durationMs) {
    if (!bgmAudio) return;
    if (duckFadeTimer) {
      clearInterval(duckFadeTimer);
      duckFadeTimer = null;
    }
    const startVol = bgmAudio.volume;
    const steps = Math.max(1, Math.round((durationMs || 220) / 25));
    let step = 0;
    duckFadeTimer = setInterval(() => {
      step += 1;
      const t = Math.min(1, step / steps);
      bgmAudio.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * t));
      if (t >= 1) {
        clearInterval(duckFadeTimer);
        duckFadeTimer = null;
      }
    }, 25);
  }

  function unlockAndStartMusic() {
    if (muted) return;
    const bgm = ensureBgm();
    if (!musicStarted || bgm.paused) {
      bgm.volume = activeVoiceAudio ? duckedBgmVolume() : normalBgmVolume();
      bgm
        .play()
        .then(() => {
          musicStarted = true;
        })
        .catch(() => {
          // Tarayıcı ilk kullanıcı etkileşimini bekliyor
        });
    }
  }

  function preloadCharacterVoices(characters) {
    (characters || []).forEach((charDef) => {
      const count = (charDef.pipeQuotes || []).length;
      for (let i = 0; i < count; i++) {
        const key = `${charDef.id}_${String(i).padStart(2, '0')}`;
        if (!preloadedVoices[key]) {
          const a = new Audio(`assets/audio/voices/${key}.mp3`);
          a.preload = 'auto';
          preloadedVoices[key] = a;
        }
      }
    });
  }

  function isMuted() {
    return muted;
  }

  function stopVoicePlayback() {
    if (activeVoiceAudio) {
      try {
        activeVoiceAudio.onended = null;
        activeVoiceAudio.onerror = null;
        activeVoiceAudio.pause();
        activeVoiceAudio.currentTime = 0;
      } catch (_) {
        // yoksay
      }
      activeVoiceAudio = null;
    }
    if (bgmAudio && !bgmAudio.paused && !muted) {
      animateBgmVolume(normalBgmVolume(), 240);
    }
  }

  function toggleMute() {
    muted = !muted;
    try {
      global.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch (_) {
      // yoksay
    }

    if (muted) {
      stopVoicePlayback();
      if (bgmAudio) {
        try {
          bgmAudio.pause();
        } catch (_) {
          // yoksay
        }
      }
    } else {
      unlockAndStartMusic();
    }
    return muted;
  }

  /**
   * Doğal MP3 klibini (özel veya yerleşik) arka plan müziğini yumuşakça kısarak oynatır
   */
  function playAudioClip(audioSrcOrElement) {
    if (muted) return;
    unlockAndStartMusic();
    stopVoicePlayback();

    let audioEl;
    if (typeof audioSrcOrElement === 'string') {
      audioEl = new Audio(audioSrcOrElement);
    } else if (audioSrcOrElement) {
      // Aynı klipte üst üste binmeyi önlemek için sıfırla
      audioEl = audioSrcOrElement;
      try {
        audioEl.currentTime = 0;
      } catch (_) {
        // yoksay
      }
    } else {
      return;
    }

    audioEl.volume = 0.98;
    activeVoiceAudio = audioEl;

    // Vecize okunurken arka plan müziğini yumuşakça kıs
    if (bgmAudio && !bgmAudio.paused) {
      animateBgmVolume(duckedBgmVolume(), 140);
    }

    const restoreMusic = () => {
      if (activeVoiceAudio === audioEl) {
        activeVoiceAudio = null;
        if (bgmAudio && !bgmAudio.paused && !muted) {
          animateBgmVolume(normalBgmVolume(), 380);
        }
      }
    };

    audioEl.onended = restoreMusic;
    audioEl.onerror = restoreMusic;
    audioEl.play().catch(restoreMusic);
  }

  /**
   * Boru geçişinde ilgili vecizenin doğal Türkçe ses kaydını oynatır
   */
  function playPipeVecize(charDef, quoteIndex) {
    if (!charDef) return null;
    const id = charDef.id;
    const quotes = charDef.pipeQuotes || [];
    const idx = ((quoteIndex || 0) % Math.max(1, quotes.length));
    const text = quotes[idx] || '';

    // Kullanıcının yüklediği özel ses klipleri varsa onları sırayla oynat
    const clips = customClips[id];
    if (clips && clips.length > 0) {
      const cIdx = customClipCursor[id] || 0;
      customClipCursor[id] = (cIdx + 1) % clips.length;
      const chosen = clips[cIdx];
      playAudioClip(chosen.url);
      return { text, isCustom: true };
    }

    // Yerleşik doğal Türkçe neural ses dosyasını oynat
    const key = `${id}_${String(idx).padStart(2, '0')}`;
    const cached = preloadedVoices[key];
    playAudioClip(cached || `assets/audio/voices/${key}.mp3`);
    return { text, isCustom: false };
  }

  /**
   * Menüde veya HUD'da karaktere tıklanınca bir vecizesini seslendirir
   */
  function speakCharacter(charDef) {
    if (!charDef) return null;
    const id = charDef.id;
    const quotes = charDef.pipeQuotes || [];
    const idx = menuLineCursor[id] || 0;
    menuLineCursor[id] = (idx + 1) % Math.max(1, quotes.length);

    const clips = customClips[id];
    if (clips && clips.length > 0) {
      const cIdx = customClipCursor[id] || 0;
      customClipCursor[id] = (cIdx + 1) % clips.length;
      const chosen = clips[cIdx];
      playAudioClip(chosen.url);
      return {
        text: `🎙️ ${chosen.name.replace(/\.[^.]+$/, '')}`,
        isCustom: true,
      };
    }

    const key = `${id}_${String(idx).padStart(2, '0')}`;
    const cached = preloadedVoices[key];
    playAudioClip(cached || `assets/audio/voices/${key}.mp3`);
    return {
      text: quotes[idx] || `${charDef.shortName} hazır!`,
      isCustom: false,
    };
  }

  // Yapay bip sesleri bilinçli olarak kaldırıldı — oyunun sesi tek, doğal ve temiz:
  // hafif Türk bağlama müziği + her boru geçişinde ve karakter tıklamasında doğal Türkçe vecizeler!
  function noop() {}

  /* ---- IndexedDB ile çoklu özel ses klibi (MP3/WAV/OGG) saklama ---- */
  function openVoiceDb() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB desteklenmiyor'));
        return;
      }
      const req = global.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'charId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function setClipsInMemory(charId, records) {
    const old = customClips[charId] || [];
    old.forEach((item) => {
      if (item.url && item.url.startsWith('blob:')) {
        URL.revokeObjectURL(item.url);
      }
    });
    customClips[charId] = (records || []).map((rec) => ({
      name: rec.name || 'Ses Kaydı',
      url: URL.createObjectURL(rec.blob),
    }));
    customClipCursor[charId] = 0;
  }

  function loadStoredCustomVoices(onLoaded) {
    openVoiceDb()
      .then((db) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const all = req.result || [];
          all.forEach((entry) => {
            if (entry.charId === CUSTOM_BGM_KEY && entry.clips && entry.clips[0]) {
              const rec = entry.clips[0];
              applyBgmSource(URL.createObjectURL(rec.blob), rec.name || 'Özel Müzik');
            } else {
              setClipsInMemory(entry.charId, entry.clips);
            }
          });
          if (typeof onLoaded === 'function') onLoaded();
        };
      })
      .catch(() => {});
  }

  function addCustomVoiceFiles(charId, fileList) {
    const files = Array.from(fileList || []).filter((f) => f && f.type.startsWith('audio/'));
    if (!files.length) {
      return Promise.reject(new Error('Lütfen MP3, WAV veya OGG ses dosyası seçin.'));
    }

    return openVoiceDb()
      .then((db) => {
        return new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          const getReq = store.get(charId);

          getReq.onsuccess = () => {
            const existing = (getReq.result && getReq.result.clips) || [];
            const added = files.map((f) => ({ name: f.name, blob: f }));
            const merged = existing.concat(added).slice(-12);
            const putReq = store.put({ charId, clips: merged });
            putReq.onsuccess = () => {
              setClipsInMemory(charId, merged);
              resolve(merged.length);
            };
            putReq.onerror = () => reject(putReq.error);
          };
          getReq.onerror = () => reject(getReq.error);
        });
      })
      .catch(() => {
        const added = files.map((f) => ({ name: f.name, blob: f }));
        setClipsInMemory(charId, added);
        return added.length;
      });
  }

  function clearCustomVoices(charId) {
    setClipsInMemory(charId, []);
    openVoiceDb()
      .then((db) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(charId);
      })
      .catch(() => {});
  }

  function getCustomVoiceCount(charId) {
    return (customClips[charId] && customClips[charId].length) || 0;
  }

  function setCustomBgmFile(file) {
    if (!file || !file.type.startsWith('audio/')) {
      return Promise.reject(new Error('Lütfen MP3, WAV veya OGG müzik dosyası seçin.'));
    }
    const url = URL.createObjectURL(file);
    applyBgmSource(url, file.name);
    if (!muted) {
      unlockAndStartMusic();
    }
    return openVoiceDb()
      .then((db) => {
        return new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const req = tx.objectStore(STORE_NAME).put({
            charId: CUSTOM_BGM_KEY,
            clips: [{ name: file.name, blob: file }],
          });
          req.onsuccess = () => resolve(file.name);
          req.onerror = () => reject(req.error);
        });
      })
      .catch(() => file.name);
  }

  function clearCustomBgm() {
    applyBgmSource(null, null);
    openVoiceDb()
      .then((db) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(CUSTOM_BGM_KEY);
      })
      .catch(() => {});
  }

  function getCustomBgmName() {
    return customBgmName;
  }

  App.Audio = {
    isMuted,
    toggleMute,
    unlockAndStartMusic,
    preloadCharacterVoices,
    playPipeVecize,
    speakCharacter,
    stopVoicePlayback,
    playFlap: noop,
    playScore: noop,
    playTeaBonus: noop,
    playMegaBonus: noop,
    playHit: noop,
    playClick: noop,
    playNewRecord: noop,
    loadStoredCustomVoices,
    addCustomVoiceFiles,
    clearCustomVoices,
    getCustomVoiceCount,
    setCustomBgmFile,
    clearCustomBgm,
    getCustomBgmName,
    getBgmPresets,
    getActiveBgmPreset,
    selectBgmPreset,
  };
})(window);
