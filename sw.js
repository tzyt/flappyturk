'use strict';

const CACHE_NAME = 'turkiyeyi-ucur-pwa-v2';
const NETWORK_TIMEOUT_MS = 3500;

const VOICE_ASSETS = [];
for (let i = 0; i < 12; i++) {
  const num = String(i).padStart(2, '0');
  VOICE_ASSETS.push(`./assets/audio/voices/rte_${num}.mp3`);
  VOICE_ASSETS.push(`./assets/audio/voices/bahceli_${num}.mp3`);
}

const CORE_ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/audio.js',
  './js/characters.js',
  './js/background.js',
  './js/game.js',
  './js/main.js',
  './manifest.webmanifest',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/heads/rte.png',
  './assets/heads/bahceli.png',
  './assets/logos/chp.svg',
  './assets/logos/hdp.png',
  './assets/logos/iyi.svg',
  './assets/audio/bg_mehter.mp3',
  './assets/audio/bg_melodik.mp3',
  './assets/audio/bg_turku.mp3',
].concat(VOICE_ASSETS);

function normalizeCacheUrl(reqUrl) {
  const u = new URL(reqUrl);
  // Query eklerini (?v=8 vb.) temizle ki çevrimdışı eşleşme kesin çalışsın
  return u.origin + u.pathname;
}

function fetchWithTimeout(req, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Network timeout')), timeoutMs);
    fetch(req, { cache: 'no-cache' })
      .then((resp) => {
        clearTimeout(timer);
        resolve(resp);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * Chrome ve Safari'nin <audio> için gönderdiği Range isteklerini önbellekten
 * geçerli 206 Partial Content olarak döndürür (PC kapalıyken bile müzik & vecize çalar!)
 */
async function buildRangeResponse(cachedResp, rangeHeader) {
  const buf = await cachedResp.arrayBuffer();
  const total = buf.byteLength;
  const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader || '');
  if (!match) return cachedResp;

  let start = match[1] ? parseInt(match[1], 10) : 0;
  let end = match[2] ? parseInt(match[2], 10) : total - 1;
  if (!Number.isFinite(start) || start < 0) start = 0;
  if (!Number.isFinite(end) || end >= total) end = total - 1;
  if (start > end || start >= total) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${total}` },
    });
  }

  const sliced = buf.slice(start, end + 1);
  const headers = new Headers(cachedResp.headers);
  headers.set('Content-Range', `bytes ${start}-${end}/${total}`);
  headers.set('Content-Length', String(sliced.byteLength));
  headers.set('Accept-Ranges', 'bytes');

  return new Response(sliced, {
    status: 206,
    statusText: 'Partial Content',
    headers,
  });
}

async function matchFromCache(req) {
  const cache = await caches.open(CACHE_NAME);
  const key = normalizeCacheUrl(req.url);
  let cached = await cache.match(key, { ignoreSearch: true });
  if (!cached) {
    cached = await cache.match(req, { ignoreSearch: true });
  }
  if (!cached && req.mode === 'navigate') {
    cached = await cache.match('./index.html', { ignoreSearch: true });
  }
  return cached;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        // Her dosyayı tek tek indirip normal anahtarla önbellekle (biri aksasa bile diğerleri kaybolmasın)
        await Promise.all(
          CORE_ASSETS.map(async (assetPath) => {
            try {
              const absUrl = new URL(assetPath, self.location.href).href;
              const resp = await fetch(absUrl, { cache: 'no-cache' });
              if (resp && resp.status === 200) {
                await cache.put(normalizeCacheUrl(absUrl), resp);
              }
            } catch (_) {
              // Kurulum sırasında erişilemeyen tekil dosyayı sessizce geç
            }
          })
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

/**
 * Akıllı Network-First + PC-Kapalı/Tunnel-502 Çevrimdışı Düşüş Stratejisi:
 * - PC açıkken sunucudaki en güncel dosyayı anında alır (canlı güncellemeler F5 ile gelir).
 * - PC kapalıysa (uçak modu, ağ kopması veya Cloudflare Tunnel 502/530/504) otomatik olarak
 *   önbellekten tam oyun + müzik + 24 vecizeyi sorunsuz oynatır!
 */
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const rangeHeader = req.headers.get('range');

  event.respondWith(
    (async () => {
      // Range (ses akışı) istekleri: önce ağı dene, PC kapalıysa / 5xx dönerse önbellekten 206 dön
      if (rangeHeader) {
        try {
          const netResp = await fetchWithTimeout(req, NETWORK_TIMEOUT_MS);
          if (netResp && netResp.status < 500) {
            return netResp;
          }
          throw new Error(`Tunnel/Server error ${netResp && netResp.status}`);
        } catch (_) {
          const cached = await matchFromCache(req);
          if (cached) {
            return buildRangeResponse(cached, rangeHeader);
          }
          return new Response('', { status: 503 });
        }
      }

      // Normal istekler: Network-First, 5xx veya zaman aşımında önbelleğe düş
      try {
        const netResp = await fetchWithTimeout(req, NETWORK_TIMEOUT_MS);
        if (!netResp || netResp.status >= 500) {
          throw new Error(`Origin unavailable: ${netResp && netResp.status}`);
        }
        if (netResp.status === 200 && netResp.type === 'basic') {
          const clone = netResp.clone();
          const key = normalizeCacheUrl(req.url);
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(key, clone))
            .catch(() => {});
        }
        return netResp;
      } catch (_) {
        const cached = await matchFromCache(req);
        if (cached) return cached;
        return new Response('Çevrimdışı önbellek bulunamadı.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
    })()
  );
});
