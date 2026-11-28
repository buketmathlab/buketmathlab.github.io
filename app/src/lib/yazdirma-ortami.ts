/**
 * YAZDIRMA ORTAMI — "düğmeye bastım, hiçbir şey olmadı" kusurunun yeri.
 *
 * Öğretmenin bildirdiği hâl: "Veli çizelgeleri sekmesine tıkladığımda
 * bir şey açılmıyor." Ölçünce çizelgeye özgü olmadığı çıktı — ekrandaki
 * ÜÇ düğmenin hiçbiri çalışmıyordu ve düğmeler kapalı da değildi.
 *
 * SEBEP PLATFORMDA: iOS ve iPadOS'ta ana ekrana eklenmiş bir web
 * uygulaması (`display: standalone`) Safari'nin yazdırma menüsünü
 * taşımıyor ve `window.print()` SESSİZCE hiçbir şey yapmıyor. Hata
 * fırlatmıyor, konsola bir şey yazmıyor — bu yüzden ekran da
 * anlayamıyordu.
 *
 * SEKİZ'in kendi manifestosu `"display": "standalone"` ve öğretmene
 * "uygulama olarak ekleyin" diye yönerge veriliyor (veli çizelgesinin
 * giriş bloğunda da yazılı). Yani bu hâl istisna değil, BEKLENEN
 * kullanım.
 *
 * TESPİT YALNIZ `navigator.standalone` İLE.
 *
 * `matchMedia('(display-mode: standalone)')` cazip görünüyor ama YANLIŞ
 * POZİTİF üretir: masaüstü Chrome/Edge'de kurulan bir PWA da o sorguya
 * `true` der, oysa orada yazdırma ÇALIŞIR. Öğretmene çalışan bir şey
 * için "çalışmıyor" demek, hiç uyarmamaktan kötü.
 *
 * `navigator.standalone` yalnız Safari'de tanımlı ve yalnız ana ekrana
 * eklenmiş hâlde `true`. Aradığımız ayrım tam olarak bu.
 */

/** Toast metni — çözümü de söylüyor, yalnız sorunu değil. */
export const YAZDIRMA_ENGELI =
  'Yazdırma, ana ekrana eklenen uygulamada çalışmıyor. Tarayıcıyı açıp '
  + 'sekizkyal.com adresinden girin, oradan yazdırabilirsiniz.';

/**
 * Saf karar — test edilebilir olsun diye tarayıcıdan ayrıldı.
 *
 * `navigator.standalone` yalnız Safari'de var; başka tarayıcıda
 * `undefined` gelir ve yazdırma engellenmez.
 */
export function uygulamaKipinde(navStandalone: unknown): boolean {
  return navStandalone === true;
}

/** Çalışan tarayıcıya bakar. Tarayıcı yoksa (test, sunucu) engel yok. */
export function yazdirmaEngelliMi(): boolean {
  if (typeof window === 'undefined') return false;
  const n = window.navigator as Navigator & { standalone?: unknown };
  return uygulamaKipinde(n.standalone);
}
