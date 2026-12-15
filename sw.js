/* 토리야 PWA 서비스 워커: 화면 파일을 보관해 인터넷 없이도 열리게 해요. 기록은 휴대폰 저장소(localStorage)에 있어서 여기서 다루지 않아요. */
/* 앱을 고칠 때마다 VERSION을 올려요(앱 안의 APP_VER와 같이). 그래야 설치한 휴대폰이 새 화면을 받아요. */
const VERSION = 'toriya-v11';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  // 브라우저 보관본(최대 10분)을 건너뛰고 서버에서 새로 받아 보관
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 화면(index.html): 인터넷이 되면 서버에 바뀐 게 있는지 꼭 확인해서 새 버전, 안 되면 보관본
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put('index.html', copy)); }
      return res;
    }).catch(() => caches.match('index.html')));
    return;
  }
  // 글꼴: 보관본을 먼저 쓰고 뒤에서 새로 받기
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(VERSION).then(c => c.match(req).then(hit => { const net = fetch(req).then(res => { c.put(req, res.clone()); return res; }).catch(() => hit); return hit || net; })));
    return;
  }
  if (url.origin === location.origin) e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
