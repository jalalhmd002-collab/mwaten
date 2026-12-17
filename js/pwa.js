(function (app) {
  'use strict';

  const APP_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
    <defs>
      <linearGradient id="tealArrowGrad" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#062856"/>
        <stop offset="48%" stop-color="#0a5f78"/>
        <stop offset="100%" stop-color="#0bb2b8"/>
      </linearGradient>
      <linearGradient id="leafGrad" x1="0%" y1="100%" x2="0%" y2="0%">
        <stop offset="0%" stop-color="#08486b"/>
        <stop offset="100%" stop-color="#0da6ad"/>
      </linearGradient>
    </defs>
    <rect width="512" height="512" fill="#8a1538"/>
    <rect x="28" y="28" width="456" height="456" rx="96" fill="#ffffff"/>
    <text x="256" y="185" text-anchor="middle" font-family="Cairo, 'Segoe UI', Tahoma, Arial, sans-serif" font-weight="800" font-size="78" fill="#062856">التمكين</text>
    <text x="256" y="255" text-anchor="middle" font-family="Cairo, 'Segoe UI', Tahoma, Arial, sans-serif" font-weight="700" font-size="54" fill="#062856">المجتمعي</text>
    <path d="M236 352 C234 326, 232 308, 228 294" fill="none" stroke="url(#leafGrad)" stroke-width="6" stroke-linecap="round"/>
    <path d="M232 328 C206 326, 184 312, 178 292 C202 288, 224 302, 232 328 Z" fill="url(#leafGrad)"/>
    <path d="M235 322 C258 318, 278 302, 282 282 C258 280, 240 296, 235 322 Z" fill="url(#leafGrad)"/>
    <path d="M229 306 C214 288, 214 268, 228 254 C242 268, 242 288, 229 306 Z" fill="url(#leafGrad)"/>
    <path d="M148 418 L204 362 C216 350, 234 350, 246 362 L254 370 C266 382, 284 382, 296 370 L342 324" fill="none" stroke="url(#tealArrowGrad)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
    <polygon points="312,298 386,294 374,368" fill="#0bb2b8"/>
  </svg>`;

  function renderPngIcon(size) {
    return new Promise((resolve) => {
      try {
        const img = new Image();
        const svgBlob = new Blob([APP_ICON_SVG], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);
        img.onload = function () {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#8a1538';
            ctx.fillRect(0, 0, size, size);
            ctx.drawImage(img, 0, 0, size, size);
            const pngDataUri = canvas.toDataURL('image/png');
            URL.revokeObjectURL(url);
            resolve(pngDataUri);
          } catch (e) {
            URL.revokeObjectURL(url);
            resolve('');
          }
        };
        img.onerror = function () {
          URL.revokeObjectURL(url);
          resolve('');
        };
        img.src = url;
      } catch (e) {
        resolve('');
      }
    });
  }

  function attachManifestAndIcons(png192, png512) {
    const favEl = document.getElementById('pwaFavicon');
    const appleEl = document.getElementById('pwaAppleTouchIcon');
    const manifestEl = document.getElementById('pwaManifestLink');

    const fallbackSvgUri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(APP_ICON_SVG);
    const icon192Url = png192 || fallbackSvgUri;
    const icon512Url = png512 || fallbackSvgUri;

    if (favEl) favEl.href = icon192Url;
    if (appleEl) appleEl.href = icon512Url;

    const manifestObj = {
      name: 'منصة التمكين المجتمعي',
      short_name: 'التمكين',
      description: 'بوابة التسجيل الذاتي وتحديث بيانات الأسر - منصة التمكين المجتمعي',
      dir: 'rtl',
      lang: 'ar',
      display: 'standalone',
      orientation: 'portrait',
      start_url: './',
      scope: './',
      background_color: '#8a1538',
      theme_color: '#8a1538',
      icons: [
        {
          src: icon192Url,
          sizes: '192x192',
          type: png192 ? 'image/png' : 'image/svg+xml',
          purpose: 'any maskable'
        },
        {
          src: icon512Url,
          sizes: '512x512',
          type: png512 ? 'image/png' : 'image/svg+xml',
          purpose: 'any maskable'
        }
      ]
    };

    try {
      const manifestJson = JSON.stringify(manifestObj);
      const manifestDataUri = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(manifestJson);
      if (manifestEl) manifestEl.href = manifestDataUri;
    } catch (e) {}
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', async () => {
      const inlineSwCode = `
        const CACHE_NAME = 'tamkeen-mwaten-pwa-v1';
        const CORE_ASSETS = ['./'];
        self.addEventListener('install', (event) => {
          self.skipWaiting();
          event.waitUntil(
            caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
          );
        });
        self.addEventListener('activate', (event) => {
          event.waitUntil(self.clients.claim());
        });
        self.addEventListener('fetch', (event) => {
          if (event.request.method !== 'GET') return;
          event.respondWith(
            fetch(event.request)
              .then((response) => {
                if (response && response.status === 200 && response.type === 'basic') {
                  const copy = response.clone();
                  caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
                }
                return response;
              })
              .catch(() => caches.match(event.request))
          );
        });
      `;

      try {
        await navigator.serviceWorker.register('./sw.js', { scope: './' });
      } catch (externalSwErr) {
        try {
          const swBlob = new Blob([inlineSwCode], { type: 'application/javascript' });
          const swBlobUrl = URL.createObjectURL(swBlob);
          await navigator.serviceWorker.register(swBlobUrl);
        } catch (blobSwErr) {
          // Ignore in restricted sandboxed iframes
        }
      }
    });
  }

  function initInstallUI() {
    const installContainer = document.getElementById('pwaInstallContainer');
    const installBtn = document.getElementById('pwaInstallBtn');
    const iosTipBox = document.getElementById('iosInstallTipBox');
    if (!installContainer || !installBtn) return;

    const showToast = (msg, isSuccess = true) => {
      if (app.utils && typeof app.utils.showToast === 'function') {
        app.utils.showToast(msg, isSuccess);
      }
    };

    let deferredInstallPrompt = null;

    const isStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;

    const isIosDevice = () =>
      /iphone|ipad|ipod/i.test(window.navigator.userAgent || '') ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    if (isStandalone()) {
      installContainer.classList.add('hidden');
      return;
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      installContainer.classList.remove('hidden');
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      installContainer.classList.add('hidden');
      if (iosTipBox) iosTipBox.classList.add('hidden');
      showToast('تم تثبيت التطبيق على هاتفك بنجاح');
    });

    installBtn.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        try {
          deferredInstallPrompt.prompt();
          const choiceResult = await deferredInstallPrompt.userChoice;
          if (choiceResult && choiceResult.outcome === 'accepted') {
            installContainer.classList.add('hidden');
          }
          deferredInstallPrompt = null;
        } catch (err) {
          console.warn('Install prompt error:', err);
        }
        return;
      }

      if (isIosDevice()) {
        if (iosTipBox) iosTipBox.classList.toggle('hidden');
        return;
      }

      showToast('للتثبيت: افتح قائمة المتصفح (⋮) واختر "تثبيت التطبيق" أو "الإضافة إلى الشاشة الرئيسية"', true);
    });
  }

  // Defer canvas icon generation so it never blocks initial render
  const scheduleIcons = window.requestIdleCallback || ((cb) => setTimeout(cb, 0));
  scheduleIcons(() => {
    Promise.all([renderPngIcon(192), renderPngIcon(512)]).then(([png192, png512]) => {
      attachManifestAndIcons(png192, png512);
    });
  });
  registerServiceWorker();

  app.pwa = { initInstallUI };
})(window.CitizenApp = window.CitizenApp || {});
