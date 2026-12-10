/**
 * BİLDİRİM DÜRTMESİ — kuyruğu beklemeden boşalt.
 *
 * Tetikleyiciler (0093, 0094) olayı KUYRUĞA yazıyor; kuyruğu gönderen
 * `push-gonder` Edge Function'ı. Kuyruk kendiliğinden boşalmıyor: biri
 * fonksiyonu çağırmalı.
 *
 * İki çağıran var ve ikisi de aynı gövdeyi çalıştırıyor:
 *
 *   • SÜPÜRME — zamanlanmış, günde bir. Hatırlatmalar ve kaçan
 *     dürtmeler için.
 *   • DÜRTME — burası. Öğretmen ödevi yayınladığı, puanı girdiği, mesaj
 *     ya da duyuru yazdığı anda bildirim beklemeden çıksın diye.
 *
 * -----------------------------------------------------------------------------
 * SESSİZ BAŞARISIZLIK — BİLEREK
 *
 * Bu çağrı düşerse öğretmene hiçbir şey söylenmiyor ve hiçbir şey
 * kaybolmuyor: olay kuyrukta duruyor, süpürme onu yine gönderecek. Yani
 * en kötü ihtimalle bildirim GECİKİR.
 *
 * Buna karşılık hatayı ekrana getirmek, ASIL İŞİ başarılı olmuş bir
 * akışın sonunda ("Ödev yayınlandı") kırmızı bir uyarı göstermek olurdu.
 * Öğretmen ödevin yayınlanmadığını sanıp tekrar denerdi. Yan işin
 * hatası, ana işin sonucunu gölgelememeli.
 *
 * -----------------------------------------------------------------------------
 * NEDEN BEKLENMİYOR (`await` YOK)
 *
 * Dürtme, öğretmenin ekranındaki "Yayınlandı" geri bildirimini
 * geciktirmemeli. Fonksiyon push servislerine HTTP isteği atıyor; bu
 * saniyeler sürebilir. Çağrı ateşlenip bırakılıyor.
 *
 * -----------------------------------------------------------------------------
 * HANGİ ROL DÜRTEBİLİR
 *
 * 0096'ya kadar yalnız öğretmen: `push-gonder` jetonu `bildirim_sayilari`
 * ile doğruluyordu ve o uç öğretmene özeldi. Ama gelen mesaj öğretmenin
 * tarayıcısından DOĞMUYOR; öğrencinin ya da velinin tarayıcısından
 * doğuyor. O taraf dürtemeyince öğretmenin bildirimi akşamki süpürmeye
 * kadar bekliyordu — saatlerce.
 *
 * Artık `oturum_gecerli_mi` ile doğrulanıyor: rol sormadan, "bu jeton
 * canlı bir oturum mu". Kapı gevşemedi, yerini değiştirdi.
 *
 * -----------------------------------------------------------------------------
 * OTURUMU KENDİ OKUYOR
 *
 * Jetonu parametre olarak alsaydı, dört çağrı yerinin ikisinde oturumu
 * bileşen ağacından aşağı taşımak gerekirdi (`acik_puanla` ve `Yazisma`
 * yalnız `token` alıyor). Kaynağı tek yerde okumak hem daha az
 * değişiklik, hem unutulması imkânsız olan yol.
 */

import { oturumOku } from '@/services/supabase';

const UC = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/push-gonder`;
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY;

export function bildirimleriDurt(): void {
  const oturum = oturumOku();
  // 0096: HER ROL DÜRTEBİLİR. Gelen mesaj öğrencinin ya da velinin
  // tarayıcısından doğuyor; onlar dürtemezse öğretmenin bildirimi
  // akşamki süpürmeye kadar bekler.
  if (!oturum || !oturum.token) return;

  void fetch(UC, {
    method: 'POST',
    headers: {
      apikey: ANON,
      Authorization: `Bearer ${ANON}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ jeton: oturum.token }),
    // Sekme kapanırken de gitsin; cevabı zaten kimse okumuyor.
    keepalive: true,
  }).catch((e) => {
    // Konsola yazılıyor ki geliştirirken görünsün; kullanıcıya gitmiyor.
    console.warn('Bildirim dürtmesi ulaşmadı (kuyrukta bekliyor):', e);
  });
}
