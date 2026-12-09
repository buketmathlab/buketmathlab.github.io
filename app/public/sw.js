/**
 * SEKİZ — servis işçisi. TEK İŞİ BİLDİRİM.
 *
 * NE YAPMIYOR: önbellekleme. Bir servis işçisi varlıkları önbelleğe
 * alabilir ve bu caziptir, ama SEKİZ'in sürüm denetimi (`useSurumDenetimi`)
 * yeni paketi fark edip sayfayı tazelemek üzerine kurulu. Araya önbellek
 * koymak, öğretmenin "yayına aldım ama değişmedi" demesine yol açardı.
 * Burada tek bir iş var: gelen bildirimi göstermek ve dokununca doğru
 * ekrana götürmek.
 *
 * -----------------------------------------------------------------------------
 * ADRES NEDEN `#` TAŞIYOR
 *
 * Uygulama HashRouter kullanıyor ve GitHub Pages statik sunuyor. Yani
 * `/yeni/ogrenci/odev/123` diye bir sayfa SUNUCUDA YOK — o adres 404
 * verir. Gerçek adres `/yeni/#/ogrenci/odev/123`.
 *
 * Bildirime dokunan öğrencinin 404 görmesi, bildirimi hiç göndermemekten
 * kötü: haber verip kapıyı kilitlemek olurdu.
 *
 * -----------------------------------------------------------------------------
 * AÇIK SEKME VARSA YENİSİ AÇILMIYOR
 *
 * Öğrenci uygulamayı açık bırakmış olabilir. Her bildirimde yeni bir
 * pencere açmak, telefonunda onlarca SEKİZ sekmesi bırakırdı. Açık olan
 * varsa o öne alınıp yönlendiriliyor.
 */

/** Yeni servis işçisi beklemeden devreye girsin. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (olay) => olay.waitUntil(self.clients.claim()));

const SIMGE = '/yeni/marka/sekiz-simge-192.png';

self.addEventListener('push', (olay) => {
  let veri = {};
  try {
    veri = olay.data ? olay.data.json() : {};
  } catch {
    /* Gövde okunamazsa bildirim yine de gösterilsin: sessiz kalmak,
       öğrencinin ödevden haberi olmaması demek. */
  }

  const baslik = veri.baslik || 'SEKİZ';
  const yol = typeof veri.yol === 'string' && veri.yol.startsWith('/') ? veri.yol : '/ogrenci';

  olay.waitUntil(
    (async () => {
      await self.registration.showNotification(baslik, {
        body: veri.metin || '',
        icon: SIMGE,
        badge: SIMGE,
        lang: 'tr',
        data: { yol },
        // AYNI OLAY İKİ KEZ GÖSTERİLMESİN. Sunucu tarafında da tekillik
        // var (0093); bu, aynı bildirimin iki cihaz kaydıyla iki kez
        // düşmesine karşı ikinci kapı.
        tag: yol,
        renotify: false,
      });

      // Uygulama simgesinde sayı. Desteklemeyen tarayıcıda sessizce geçilir.
      if ('setAppBadge' in self.navigator) {
        try {
          await self.navigator.setAppBadge();
        } catch {
          /* rozet isteğe bağlı bir süs; başarısızlığı bildirimi bozmaz */
        }
      }
    })(),
  );
});

self.addEventListener('notificationclick', (olay) => {
  olay.notification.close();

  const yol = (olay.notification.data && olay.notification.data.yol) || '/ogrenci';
  const hedef = new URL('#' + yol, self.registration.scope).href;

  olay.waitUntil(
    (async () => {
      if ('clearAppBadge' in self.navigator) {
        try {
          await self.navigator.clearAppBadge();
        } catch {
          /* yok sayılır */
        }
      }

      const pencereler = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const p of pencereler) {
        if (p.url.startsWith(self.registration.scope)) {
          await p.focus();
          // `navigate` her tarayıcıda yok; yoksa hash elle yazılıyor.
          if ('navigate' in p) {
            try {
              await p.navigate(hedef);
              return;
            } catch {
              /* aşağıdaki mesaj yoluna düşülür */
            }
          }
          p.postMessage({ tur: 'sekiz:bildirim-yolu', yol });
          return;
        }
      }

      await self.clients.openWindow(hedef);
    })(),
  );
});
