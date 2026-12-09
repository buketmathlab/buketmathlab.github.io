/**
 * BİLDİRİM ORTAMI — "aç" düğmesinin gösterilip gösterilmeyeceği.
 *
 * `yazdirma-ortami.ts` ile aynı dersin ikinci uygulaması: platformun ne
 * yapabildiğini TAHMİN ETMEK yerine ÖLÇMEK, ve yapamıyorsa bunu açıkça
 * söylemek. Orada öğretmen çalışmayan bir yazdır düğmesine basıyordu;
 * burada da öğrenciye hiç çalışmayacak bir "Bildirimleri aç" düğmesi
 * göstermek aynı kusur olurdu.
 *
 * -----------------------------------------------------------------------------
 * iOS'UN ŞARTI: ÖNCE ANA EKRANA EKLE
 *
 * iPhone ve iPad'de web bildirimleri YALNIZ ana ekrana eklenmiş
 * uygulamada çalışıyor (iOS 16.4'ten beri). Safari sekmesinde
 * `window.PushManager` HİÇ TANIMLI DEĞİL.
 *
 * Bu Apple'ın koyduğu bir sınır; aşamayız, gizleyemeyiz. Yapabileceğimiz
 * tek dürüst şey, öğrenciye NE YAPMASI gerektiğini söylemek — kurulum
 * adımları `kod-fisi.ts`'de zaten var ve öğretmenin kendi cihazında
 * doğrulandı.
 *
 * -----------------------------------------------------------------------------
 * `navigator.standalone` NEDEN BURADA DA ÖLÇÜ
 *
 * `yazdirma-ortami.ts`'de yazıldığı gibi: bu özellik yalnız iOS
 * Safari'de tanımlı. Tanımlı ama `true` değilse, kişi iPhone'da ve
 * uygulamayı ana ekrana EKLEMEMİŞ demektir — "kurulmalı" hâli tam olarak
 * bu. `matchMedia('(display-mode: standalone)')` burada da yanlış pozitif
 * üretirdi.
 */

export type BildirimHali =
  /** iOS Safari sekmesi: önce ana ekrana eklenmeli. */
  | 'kurulmali'
  /** Tarayıcı web push bilmiyor. Yapılacak bir şey yok. */
  | 'desteklenmiyor'
  /** İzin daha önce reddedilmiş; tarayıcı bir daha sormaz. */
  | 'reddedildi'
  /** Açılabilir. */
  | 'kapali'
  /** Bu cihazda abonelik var. */
  | 'acik';

export type OrtamOlcusu = {
  /** `navigator.standalone` — yalnız iOS Safari'de tanımlı. */
  navStandalone: unknown;
  /** `'PushManager' in window && 'serviceWorker' in navigator` */
  pushVar: boolean;
  /** `Notification.permission`; API yoksa null. */
  izin: NotificationPermission | null;
  /** Bu cihazda kayıtlı abonelik bulundu mu. */
  abone: boolean;
};

/**
 * Saf karar — tarayıcıdan ayrıldı ki her hâl testte kurulabilsin.
 *
 * SIRA ÖNEMLİ. Önce "yapabilir mi", sonra "izin var mı", en sonda
 * "abone mi". Ters sırada sorsaydık, push'u hiç desteklemeyen bir
 * tarayıcıda `Notification.permission` okumaya çalışırdık.
 */
export function bildirimHali(o: OrtamOlcusu): BildirimHali {
  if (!o.pushVar) {
    // YALNIZ `false` kuruluma yönlendiriyor: iOS Safari sekmesi.
    //
    // `true` olsaydı uygulama ZATEN ana ekranda demektir ve push yine
    // yoksa sebep eski bir iOS sürümüdür — yapılmış bir işi yeniden
    // istemek, öğrenciyi çözümsüz bir döngüye sokardı.
    //
    // `undefined` ise iOS dışı bir tarayıcıdayız; orada ana ekrana
    // eklemek push getirmez.
    return o.navStandalone === false ? 'kurulmali' : 'desteklenmiyor';
  }
  if (o.izin === 'denied') return 'reddedildi';
  return o.abone ? 'acik' : 'kapali';
}

/** Çalışan tarayıcıyı ölçer. Tarayıcı yoksa (test, sunucu) push yok sayılır. */
export function ortamiOlc(abone: boolean): OrtamOlcusu {
  if (typeof window === 'undefined') {
    return { navStandalone: undefined, pushVar: false, izin: null, abone: false };
  }
  const n = window.navigator as Navigator & { standalone?: unknown };
  return {
    navStandalone: n.standalone,
    pushVar: 'PushManager' in window && 'serviceWorker' in navigator,
    izin: 'Notification' in window ? Notification.permission : null,
    abone,
  };
}

/**
 * VAPID açık anahtarı — base64url'den `Uint8Array`'e.
 *
 * `pushManager.subscribe` ham bayt istiyor. Anahtar GİZLİ DEĞİL: imzayı
 * doğrulamaya yarar, imza atmaya değil. Gizli olan eşi yalnız Supabase
 * ortam değişkeninde duruyor ve tarayıcıya hiç gelmiyor.
 */
export function anahtariBaytaCevir(base64url: string): Uint8Array {
  const dolgu = '='.repeat((4 - (base64url.length % 4)) % 4);
  const duz = (base64url + dolgu).replace(/-/g, '+').replace(/_/g, '/');
  const ham = atob(duz);
  const bayt = new Uint8Array(ham.length);
  for (let i = 0; i < ham.length; i += 1) bayt[i] = ham.charCodeAt(i);
  return bayt;
}
