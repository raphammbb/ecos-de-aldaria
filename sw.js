const CACHE = 'ecos-de-aldaria-v6';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './src/config/constants.js',
  './src/world/noise.js',
  './src/world/Biomes.js',
  './src/world/Abilities.js',
  './src/world/Highscore.js',
  './src/world/ChunkGenerator.js',
  './src/world/World.js',
  './src/entities/Player.js',
  './src/entities/Enemy.js',
  './src/entities/PowerUp.js',
  './src/audio/SoundManager.js',
  './src/ui/HUD.js',
  './src/ui/TouchControls.js',
  './src/scenes/BootScene.js',
  './src/scenes/GameScene.js',
  './src/main.js',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-180.png',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.url.includes('cdn.jsdelivr.net')) return; // Phaser via CDN, sempre rede/cache do browser
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request))
  );
});
