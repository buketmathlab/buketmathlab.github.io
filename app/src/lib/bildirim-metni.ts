/**
 * BİLDİRİM KARTININ METİNLERİ — tek kaynak.
 *
 * `marka-metni.ts` deseni: ekranda ve denetimde aynı cümle okunsun.
 * Denetim betiği bu sabitleri içe aktarıyor, yani metin değişirse test
 * de onunla değişir — ekranla testin ayrışması mümkün olmuyor.
 *
 * DİL: öğrenciye "sen" (öğrenci kabuğunun geri kalanıyla aynı).
 */

import { ADRES } from './kod-fisi';
import type { BildirimHali } from './bildirim-ortami';

export const BILDIRIM_BASLIK = 'Bildirimler';

/**
 * NE GELECEĞİ SAYILIYOR, "haberdar ol" denmiyor.
 *
 * Öğrenci neye izin verdiğini bilmeli. Beş olayın dördü burada tek tek
 * yazılı; son tarih hatırlatması da onlardan biri. Belirsiz bir söz
 * ("önemli gelişmeler") izin istemek değil, izin koparmak olurdu.
 */
export const BILDIRIM_NE_GELIR =
  'Yeni ödev verildiğinde, son tarih yaklaştığında, puanın verildiğinde, '
  + 'öğretmenin sana mesaj ya da duyuru yazdığında telefonuna haber düşer.';

export const BILDIRIM_AC = 'Bildirimleri aç';
export const BILDIRIM_KAPAT = 'Bildirimleri kapat';
export const BILDIRIM_ACIK = 'Bu cihazda bildirimler açık.';

/** Kurulum gerekiyorsa gösterilen adımlar — fişteki yönergeyle aynı yol. */
export const BILDIRIM_KURULUM_BASLIK =
  'iPhone ve iPad’de bildirim, yalnız ana ekrana eklenmiş uygulamada çalışır.';

export const BILDIRIM_KURULUM_ADIMLARI: readonly string[] = [
  `Safari’de ${ADRES} aç (Chrome ya da Google değil).`,
  'Alttaki üç nokta → “Paylaş” → açılan pencereyi yukarı kaydır.',
  '“Ana Ekrana Ekle” → “Ekle”.',
  'Sonra uygulamayı ana ekrandan aç ve buraya geri gel.',
];

/**
 * REDDEDİLMİŞ İZİN — düğme göstermenin anlamı yok.
 *
 * Tarayıcı bir kez "izin verme" dendikten sonra bir daha SORMAZ; aynı
 * düğmeyi göstermek, basıldığında hiçbir şey olmayan bir düğme olurdu.
 * Yazdırma kusurunda öğrenilen ders: çalışmayan düğme, olmayan düğmeden
 * kötüdür.
 */
export const BILDIRIM_REDDEDILDI =
  'Bu cihazda bildirim izni daha önce reddedilmiş. Tarayıcının ayarlarından '
  + 'SEKİZ için bildirime izin verirsen buradan açabilirsin.';

export const BILDIRIM_DESTEKLENMIYOR =
  'Bu tarayıcı bildirim göndermeyi desteklemiyor. Ödevlerini uygulamadan '
  + 'takip etmeye devam edebilirsin.';

export const BILDIRIM_HATA =
  'Bildirim açılamadı. İnternet bağlantını kontrol edip tekrar dene.';

export const BILDIRIM_IZIN_VERILMEDI =
  'İzin verilmedi, bu yüzden bildirim açılmadı.';

/** Kartın o anki durumuna göre ana cümle — denetim bunu okuyor. */
export function bildirimDurumMetni(hal: BildirimHali): string {
  switch (hal) {
    case 'kurulmali':
      return BILDIRIM_KURULUM_BASLIK;
    case 'desteklenmiyor':
      return BILDIRIM_DESTEKLENMIYOR;
    case 'reddedildi':
      return BILDIRIM_REDDEDILDI;
    case 'acik':
      return BILDIRIM_ACIK;
    case 'kapali':
    default:
      return BILDIRIM_NE_GELIR;
  }
}
