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

  /*
   * ETİKET OLAY BAŞINA BENZERSİZ — 0097'DE DÜZELTİLEN KUSUR.
   *
   * Önce `tag: yol` yazıyordu. `yol` PAYLAŞILAN bir değer: bütün mesaj
   * bildirimleri `/ogrenci/mesajlar`, bütün duyurular `/ogrenci`. Aynı
   * etiketli ikinci bildirim birincinin YERİNE geçiyor ve
   * `renotify: false` olduğu için ses de çıkarmıyor.
   *
   * Canlıda ölçüldü: bir süpürme ÜÇ bildirim gönderdi, öğretmen BİR
   * tane gördü ve "bildirim gelmedi" dedi. Haklıydı.
   *
   * Artık etiket olayın kimliğini taşıyor (`tur:kaynak`). Tekillik zaten
   * kuyrukta var (0093), yani etiketin ikinci kapı olmasına gerek yok.
   *
   * `kaynak` gelmezse ZAMAN DAMGASI kullanılıyor — yani şüphede kalınca
   * bildirim GÖSTERİLİYOR. Sessizce yutmak, fazladan göstermekten kötü.
   */
  const tur = typeof veri.tur === 'string' && veri.tur ? veri.tur : 'bildirim';
  // YEDEK DEĞER GERÇEKTEN BENZERSİZ OLMALI. Önce `Date.now()` yazmıştım;
  // denetim yakaladı: aynı milisaniyede gelen iki bildirim yine aynı
  // etiketi alıyor ve ikincisi sessizce birincinin üstüne yazılıyordu —
  // yani düzeltmenin kendisi, düzelttiği kusuru küçük ölçekte
  // tekrarlıyordu. Rastgele ek bunu kapatıyor.
  const kaynak =
    typeof veri.kaynak === 'string' && veri.kaynak
      ? veri.kaynak
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  olay.waitUntil(
    (async () => {
      await self.registration.showNotification(baslik, {
        body: veri.metin || '',
        icon: SIMGE,
        badge: SIMGE,
        lang: 'tr',
        data: { yol },
        tag: `${tur}:${kaynak}`,
        // Etiket zaten benzersiz; yine de açık yazılıyor ki birisi
        // etiketi paylaşılan bir değere çevirirse sessizlik geri gelmesin.
        renotify: true,
      });

      /*
       * ROZET — 0098'DE YENİDEN YAZILDI. İKİ KUSUR BİRDEN.
       *
       * Önce şöyleydi:
       *
       *     try {
       *       const bekleyen = await self.registration.getNotifications();
       *       await self.navigator.setAppBadge(bekleyen.length || 1);
       *     } catch {}
       *
       * (a) SAYI YANLIŞ ŞEYİ SAYIYORDU. `getNotifications()` O ANDA
       *     EKRANDA DURAN bildirimleri veriyor. Bildirim merkezi
       *     temizlenince sıfırlanıyor, oysa haber hâlâ okunmamış. Rozetin
       *     anlamı "kaç okunmamış haberin var" — onu bilen tek yer
       *     sunucu, ve 0098'den beri yükte geliyor (`rozet`).
       *
       * (b) İKİ ÇAĞRI AYNI `try` İÇİNDEYDİ. `getNotifications()` bir
       *     tarayıcıda hata verirse `setAppBadge` HİÇ ÇAĞRILMIYORDU:
       *     rozet sessizce düşüyor, sebebi hiçbir yere yazılmıyor.
       *     Konteynerdeki Chromium o çağrıyı sorunsuz yaptığı için kendi
       *     ölçümüm bu kusuru GÖREMEZDİ. Artık her çağrı kendi
       *     korumasında ve sayı bulunamasa bile rozet yazılıyor.
       *
       * DÜRÜST SINIR DURUYOR: iPhone'da rozeti göstermek kullanıcının
       * iOS Ayarlar'ındaki tercihine bağlı ve WebKit o tercihi web'e HİÇ
       * açmıyor — yani "yazdım ama görünmüyor" hâli buradan ölçülemez.
       * Desteklenmiyorsa blok sessizce geçiliyor; bildirimin kendisi
       * yine görünüyor, güvenilir kanal o.
       */
      let sayi = Number(veri.rozet);
      if (!Number.isFinite(sayi) || sayi < 1) {
        // Yük rozet taşımıyorsa (eski sürüm gönderici) ekrandaki
        // bildirimlere düşülüyor — KENDİ KORUMASINDA.
        sayi = 0;
        try {
          const bekleyen = await self.registration.getNotifications();
          sayi = bekleyen.length;
        } catch {
          /* sayı bulunamadı; aşağıdaki taban devreye giriyor */
        }
      }
      // Bir bildirim GÖSTERDİK: rozet en az 1 olmalı. Sıfır yazmak
      // `clearAppBadge` ile aynı şey ve "haber var" demenin tersi olurdu.
      if (sayi < 1) sayi = 1;

      if ('setAppBadge' in self.navigator) {
        try {
          await self.navigator.setAppBadge(sayi);
        } catch {
          /* rozet isteğe bağlı; başarısızlığı bildirimi bozmaz */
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
