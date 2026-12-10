/**
 * BİLDİRİM KARTININ METİNLERİ — tek kaynak.
 *
 * `marka-metni.ts` deseni: ekranda ve denetimde aynı cümle okunsun.
 * Denetim betiği bu sabitleri içe aktarıyor, yani metin değişirse test
 * de onunla değişir — ekranla testin ayrışması mümkün olmuyor.
 *
 * -----------------------------------------------------------------------------
 * İKİ MUHATAP, İKİ DİL
 *
 * Öğrenciye "sen", veliye "siz" — kabukların geri kalanıyla ve
 * `kod-fisi.ts`'teki fiş metinleriyle aynı ayrım. Tek metin yazıp ikisine
 * birden kullanmak, velinin ekranında senli bir cümle bırakırdı.
 *
 * NE GELECEĞİ DE FARKLI, ÇÜNKÜ GERÇEKTEN FARKLI: öğrenciye beş olay,
 * veliye yalnız öğretmen mesajı (0095), öğretmene yalnız GELEN mesaj
 * (0096). Birine ötekinin kapsamını yazmak, gelmeyecek bildirimler için
 * söz vermek olurdu.
 */

import { ADRES } from './kod-fisi';
import type { BildirimHali } from './bildirim-ortami';

export type BildirimRolu = 'ogrenci' | 'veli' | 'ogretmen';

export const BILDIRIM_BASLIK = 'Bildirimler';

export const BILDIRIM_AC = 'Bildirimleri aç';
export const BILDIRIM_KAPAT = 'Bildirimleri kapat';

/**
 * NE GELECEĞİ SAYILIYOR, "haberdar ol" denmiyor.
 *
 * Kişi neye izin verdiğini bilmeli. Belirsiz bir söz ("önemli
 * gelişmeler") izin istemek değil, izin koparmak olurdu.
 */
const NE_GELIR: Record<BildirimRolu, string> = {
  ogrenci:
    'Yeni ödev verildiğinde, son tarih yaklaştığında, puanın verildiğinde, '
    + 'öğretmenin sana mesaj ya da duyuru yazdığında telefonuna haber düşer.',
  veli:
    'Öğretmen size mesaj yazdığında telefonunuza haber düşer. '
    + 'Mesajın kendisi bildirimde görünmez; uygulamadan okursunuz.',
  // ÖĞRETMENDE AD DA YOK: kilit ekranı öğretmenler odasında
  // başkasının gözüne girebilir ve yazışmanın kime ait olduğu da
  // kişisel veri. Öğretmenin kendi kararı.
  ogretmen:
    'Bir öğrenci ya da veli size mesaj yazdığında telefonunuza haber düşer. '
    + 'Kimden geldiği ve mesajın kendisi bildirimde görünmez; uygulamadan okursunuz.',
};

const ACIK: Record<BildirimRolu, string> = {
  ogrenci: 'Bu cihazda bildirimler açık.',
  veli: 'Bu cihazda bildirimler açık.',
  ogretmen: 'Bu cihazda bildirimler açık.',
};

/** Kurulum gerekiyorsa gösterilen adımlar — fişteki yönergeyle aynı yol. */
export const BILDIRIM_KURULUM_BASLIK =
  'iPhone ve iPad’de bildirim, yalnız ana ekrana eklenmiş uygulamada çalışır.';

const KURULUM: Record<BildirimRolu, readonly string[]> = {
  ogrenci: [
    `Safari’de ${ADRES} aç (Chrome ya da Google değil).`,
    'Alttaki üç nokta → “Paylaş” → açılan pencereyi yukarı kaydır.',
    '“Ana Ekrana Ekle” → “Ekle”.',
    'Sonra uygulamayı ana ekrandan aç ve buraya geri gel.',
  ],
  veli: [
    `Safari’de ${ADRES} yazın (Chrome ya da Google değil).`,
    'Alttaki üç nokta → “Paylaş” → açılan pencereyi yukarı kaydırın.',
    '“Ana Ekrana Ekle” → “Ekle”.',
    'Sonra uygulamayı ana ekrandan açıp buraya geri gelin.',
  ],
  ogretmen: [
    `Safari’de ${ADRES} yazın (Chrome ya da Google değil).`,
    'Alttaki üç nokta → “Paylaş” → açılan pencereyi yukarı kaydırın.',
    '“Ana Ekrana Ekle” → “Ekle”.',
    'Sonra uygulamayı ana ekrandan açıp buraya geri gelin.',
  ],
};

/**
 * REDDEDİLMİŞ İZİN — düğme göstermenin anlamı yok.
 *
 * Tarayıcı bir kez "izin verme" dendikten sonra bir daha SORMAZ; aynı
 * düğmeyi göstermek, basıldığında hiçbir şey olmayan bir düğme olurdu.
 * Yazdırma kusurunda öğrenilen ders: çalışmayan düğme, olmayan düğmeden
 * kötüdür.
 */
const REDDEDILDI: Record<BildirimRolu, string> = {
  ogrenci:
    'Bu cihazda bildirim izni daha önce reddedilmiş. Tarayıcının ayarlarından '
    + 'SEKİZ için bildirime izin verirsen buradan açabilirsin.',
  veli:
    'Bu cihazda bildirim izni daha önce reddedilmiş. Tarayıcının ayarlarından '
    + 'SEKİZ için bildirime izin verirseniz buradan açabilirsiniz.',
  ogretmen:
    'Bu cihazda bildirim izni daha önce reddedilmiş. Tarayıcının ayarlarından '
    + 'SEKİZ için bildirime izin verirseniz buradan açabilirsiniz.',
};

const DESTEKLENMIYOR: Record<BildirimRolu, string> = {
  ogrenci:
    'Bu tarayıcı bildirim göndermeyi desteklemiyor. Ödevlerini uygulamadan '
    + 'takip etmeye devam edebilirsin.',
  veli:
    'Bu tarayıcı bildirim göndermeyi desteklemiyor. Mesajları uygulamadan '
    + 'takip etmeye devam edebilirsiniz.',
  ogretmen:
    'Bu tarayıcı bildirim göndermeyi desteklemiyor. Mesajları uygulamadan '
    + 'takip etmeye devam edebilirsiniz.',
};

export const BILDIRIM_HATA: Record<BildirimRolu, string> = {
  ogrenci: 'Bildirim açılamadı. İnternet bağlantını kontrol edip tekrar dene.',
  veli: 'Bildirim açılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.',
  ogretmen: 'Bildirim açılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.',
};

export const BILDIRIM_IZIN_VERILMEDI: Record<BildirimRolu, string> = {
  ogrenci: 'İzin verilmedi, bu yüzden bildirim açılmadı.',
  veli: 'İzin verilmedi, bu yüzden bildirim açılmadı.',
  ogretmen: 'İzin verilmedi, bu yüzden bildirim açılmadı.',
};

/* ---------------------------------------------------------------------------
 * ROZET SINAMASI — YALNIZ ÖĞRETMENDE (0098)
 *
 * NEDEN BİR DÜĞMEYE İHTİYAÇ VAR. Ana ekrandaki sayıyı göstermek
 * kullanıcının iOS Ayarlar'ındaki tercihine bağlı ve WebKit'in kendi
 * belgesi bunu açıkça yazıyor: kişi bildirim iznini açık bırakıp rozeti
 * kapatmış olabilir, ve "bu tercihi web uygulamasına hiç açmıyoruz".
 * Yani kod, rozetin görünüp görünmediğini SORAMIYOR.
 *
 * Sorulamayan şey sınanabilir: düğme sayfadan bir rozet yazıyor ve
 * bakmayı kişiye bırakıyor. Görünüyorsa tercih açık, görünmüyorsa kapalı
 * — teşhis iki dakikada bitiyor, tahminle değil bakarak.
 *
 * NEDEN YALNIZ ÖĞRETMENDE. Öğrencinin ve velinin panosunda bir sınama
 * düğmesinin işi yok; onlar bir kusur aramıyor. Kart üçünde de duruyor,
 * bu bölüm yalnız öğretmende çiziliyor.
 * ------------------------------------------------------------------- */

export const ROZET_SINA = 'Rozeti sına';
export const ROZET_TEMIZLE = 'Rozeti temizle';

export const ROZET_ACIKLAMA =
  'Ana ekrandaki uygulama simgesinin üzerinde bildirim sayısı görünmüyorsa '
  + 'bunu sınayabilirsiniz: aşağıdaki düğmeye basıp ana ekrana çıkın.';

export const ROZET_SINAMA_SONUC =
  'Şimdi ana ekrana çıkıp SEKİZ simgesine bakın. Üzerinde 1 görüyorsanız rozet '
  + 'çalışıyor. Görmüyorsanız iPhone’da Ayarlar → Bildirimler → SEKİZ → '
  + '“Rozetler” kapalı demektir; oradan açabilirsiniz.';

export const ROZET_DESTEKLENMIYOR =
  'Bu cihaz ana ekran rozetini desteklemiyor. Bildirimin kendisi yine geliyor.';

export function bildirimKurulumAdimlari(rol: BildirimRolu): readonly string[] {
  return KURULUM[rol];
}

/** Kartın o anki durumuna göre ana cümle — denetim bunu okuyor. */
export function bildirimDurumMetni(hal: BildirimHali, rol: BildirimRolu): string {
  switch (hal) {
    case 'kurulmali':
      return BILDIRIM_KURULUM_BASLIK;
    case 'desteklenmiyor':
      return DESTEKLENMIYOR[rol];
    case 'reddedildi':
      return REDDEDILDI[rol];
    case 'acik':
      return ACIK[rol];
    case 'kapali':
    default:
      return NE_GELIR[rol];
  }
}
