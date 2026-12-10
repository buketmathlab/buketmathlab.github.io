import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useOturum } from '@/hooks/oturum-baglam';
import {
  anahtariBaytaCevir,
  bildirimHali,
  ortamiOlc,
  type BildirimHali,
} from '@/lib/bildirim-ortami';
import {
  BILDIRIM_AC,
  BILDIRIM_BASLIK,
  BILDIRIM_HATA,
  BILDIRIM_IZIN_VERILMEDI,
  BILDIRIM_KAPAT,
  bildirimDurumMetni,
  bildirimKurulumAdimlari,
  ROZET_ACIKLAMA,
  ROZET_DESTEKLENMIYOR,
  ROZET_SINA,
  ROZET_SINAMA_SONUC,
  ROZET_TEMIZLE,
  type BildirimRolu,
} from '@/lib/bildirim-metni';
import { rpc } from '@/services/supabase';

/**
 * "Bildirimleri aç" kartı — öğrenci, veli ve öğretmen panosunun altında.
 *
 * NEDEN SEKME DEĞİL, AYARLAR EKRANI DA DEĞİL. Öğrenci kabuğunda dört,
 * veli kabuğunda beş sekme var; bir yenisi başparmak hedeflerini
 * daraltırdı. `KodYenilemeKarti` aynı soruyu daha önce cevaplamıştı:
 * bir kez dokunulup bırakılacak bir iş, panonun altında bir kart.
 *
 * -----------------------------------------------------------------------------
 * ROL OTURUMDAN OKUNUYOR, PROP OLARAK ALINMIYOR
 *
 * Kart üç panoda da duruyor ve metinleri role göre değişiyor (öğrenciye
 * "sen", veliye ve öğretmene "siz"; kapsam üçünde de farklı). Rolü prop
 * yapsaydık çağrı yerlerinden biri yanlış yazıldığında veli ekranında
 * senli bir cümle, ya da o role hiç gelmeyecek olayların sözü görünürdü.
 * Oturum zaten rolü taşıyor; tek kaynaktan okumak o kusuru imkânsız
 * kılıyor.
 *
 * -----------------------------------------------------------------------------
 * İZİN YALNIZ DOKUNUŞLA İSTENİYOR
 *
 * Sayfa açılır açılmaz `Notification.requestPermission()` çağırmak
 * teknik olarak mümkün ama iki sebeple yapılmıyor:
 *
 *   1. Tarayıcılar kullanıcı hareketi olmadan gelen izin isteğini
 *      sessizce reddediyor — yani kart kendiliğinden kendini yakardı.
 *   2. Ne için izin istendiğini okumadan karar veren kişi "izin verme"
 *      der ve tarayıcı BİR DAHA SORMAZ. Tek atışlık bir hakkı,
 *      açıklama okunmadan harcamak olurdu.
 *
 * -----------------------------------------------------------------------------
 * SUNUCUYA DA SORULUYOR — TEK TARAYICI, TEK ABONELİK
 *
 * Bir tarayıcı bir origin için YALNIZ BİR push aboneliği tutabilir. Aynı
 * telefonun aynı tarayıcısında önce öğrenci, sonra veli giriş yaparsa
 * kayıt veliye geçiyor (0095, 4. madde). Tarayıcı hâlâ "abonelik var"
 * diyor ama o abonelik artık ötekinin.
 *
 * Bu yüzden `push_abone_mi` ile SUNUCUYA soruluyor: "bu cihazdaki kayıt
 * benim mi". Sormasaydık devri alınmış cihazda kart "bildirimler açık"
 * der, hiçbir bildirim gelmez ve kimse sebebini anlamazdı. Ekranın
 * doğru söylemesi, kusuru gizlemekten iyi.
 *
 * -----------------------------------------------------------------------------
 * SERVİS İŞÇİSİ ANCAK BURADA KAYDEDİLİYOR
 *
 * Kök adreste (`sekizkyal.com/`) eski uygulama duruyor. Koruyan şey
 * işçinin YOKLUĞU değil, KAPSAMI: `/yeni/sw.js`'in kapsamı `/yeni/` ve
 * kökü kontrol etmesi tarayıcı tarafından engelleniyor. İşçinin `fetch`
 * dinleyicisi de yok — hiçbir isteği karşılamıyor, sürüm denetimini
 * bozamıyor. Yine de kayıt TEMBEL: bildirimi açmayanın cihazında hiç
 * oluşmuyor. `pwa-denetimi` üçünü de ölçüyor.
 */

const SW_KAPSAM = import.meta.env.BASE_URL;
const SW_YOLU = `${import.meta.env.BASE_URL}sw.js`;
const VAPID = import.meta.env.VITE_VAPID_PUBLIC;

/** Kayıtlı aboneliği ARAR — kayıt YAPMAZ. Mount sırasında çağrılıyor. */
async function mevcutAbonelik(): Promise<PushSubscription | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const kayit = await navigator.serviceWorker.getRegistration(SW_KAPSAM);
    if (!kayit) return null;
    return await kayit.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export function BildirimKarti() {
  const { oturum } = useOturum();
  // MÜDÜR DIŞARIDA: yazışması yok, bildirilecek olayı da yok (0096).
  const gecerliRol =
    oturum?.rol === 'veli' || oturum?.rol === 'ogrenci' || oturum?.rol === 'ogretmen';
  const rol: BildirimRolu =
    oturum?.rol === 'veli' ? 'veli' : oturum?.rol === 'ogretmen' ? 'ogretmen' : 'ogrenci';

  // null: henüz ölçülmedi. Ölçülmeden kart çizilmiyor ki "aç" düğmesi
  // bir an görünüp sonra kaybolmasın.
  const [hal, setHal] = useState<BildirimHali | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  // Rozet sınamasının sonucu — null: henüz sınanmadı.
  const [rozetNotu, setRozetNotu] = useState<string | null>(null);

  /**
   * Cihazdaki abonelik BU ROLE mi ait — cevabı sunucu veriyor.
   * Ağ düşerse tarayıcının dediğine düşülüyor; kart çizilmeden kalmaktansa
   * eldeki en iyi bilgiyle çizilsin.
   */
  const abonelikDurumu = useCallback(async (): Promise<boolean> => {
    const ab = await mevcutAbonelik();
    if (!ab) return false;
    try {
      const y = await rpc<{ abone: boolean }>('push_abone_mi', {
        p_token: oturum?.token,
        p_endpoint: ab.endpoint,
      });
      return y.abone === true;
    } catch {
      return true;
    }
  }, [oturum?.token]);

  const olc = useCallback(async () => {
    setHal(bildirimHali(ortamiOlc(await abonelikDurumu())));
  }, [abonelikDurumu]);

  useEffect(() => {
    if (!gecerliRol) return undefined;
    let iptal = false;
    void (async () => {
      const abone = await abonelikDurumu();
      if (!iptal) setHal(bildirimHali(ortamiOlc(abone)));
    })();
    return () => {
      iptal = true;
    };
  }, [gecerliRol, abonelikDurumu]);

  async function ac() {
    setYukleniyor(true);
    setHata(null);
    try {
      if (!VAPID) throw new Error('VAPID açık anahtarı pakete girmemiş');

      const izin = await Notification.requestPermission();
      if (izin !== 'granted') {
        // Reddedilen izin bir hata değil, bir KARAR. Ekran suçlamıyor,
        // yalnız sonucu söylüyor.
        setHata(BILDIRIM_IZIN_VERILMEDI[rol]);
        await olc();
        return;
      }

      const kayit = await navigator.serviceWorker.register(SW_YOLU, { scope: SW_KAPSAM });
      await navigator.serviceWorker.ready;

      const abonelik = await kayit.pushManager.subscribe({
        // Zorunlu: her push bir bildirim göstermeli. Sessiz push yok.
        userVisibleOnly: true,
        applicationServerKey: anahtariBaytaCevir(VAPID) as BufferSource,
      });

      const j = abonelik.toJSON();
      await rpc('push_abone_ol', {
        p_token: oturum?.token,
        p_endpoint: abonelik.endpoint,
        p_p256dh: j.keys?.p256dh,
        p_auth: j.keys?.auth,
      });

      setHal('acik');
    } catch (e) {
      console.error('Bildirim açılamadı:', e);
      setHata(e instanceof Error && e.message ? e.message : BILDIRIM_HATA[rol]);
      await olc();
    } finally {
      setYukleniyor(false);
    }
  }

  async function kapat() {
    setYukleniyor(true);
    setHata(null);
    try {
      const abonelik = await mevcutAbonelik();
      if (abonelik) {
        // ÖNCE SUNUCU, SONRA CİHAZ. Ters sırada yapsaydık ve sunucu
        // çağrısı düşseydi, kayıt sunucuda kalır ve ölü adrese gönderim
        // denenirdi. Bu sırada en kötü ihtimal, kaydın sunucuda silinip
        // cihazda kalması — o da hiçbir bildirim getirmez.
        await rpc('push_aboneligi_birak', {
          p_token: oturum?.token,
          p_endpoint: abonelik.endpoint,
        });
        await abonelik.unsubscribe();
      }
      setHal('kapali');
    } catch (e) {
      console.error('Bildirim kapatılamadı:', e);
      setHata(e instanceof Error && e.message ? e.message : BILDIRIM_HATA[rol]);
      await olc();
    } finally {
      setYukleniyor(false);
    }
  }

  /**
   * ROZETİ SAYFADAN YAZ — ölçüm, özellik değil.
   *
   * Servis işçisinden yazılan rozet görünmüyorsa iki sebep olabilir:
   * iOS Ayarlar'daki "Rozetler" tercihi kapalı, ya da kusur push
   * yolunda. Sayfadan yazmak ikisini ayırıyor: burada görünüyorsa tercih
   * açık demektir.
   *
   * Sunucuya dokunmuyor, hiçbir şey göndermiyor — yalnız işletim
   * sistemine bir sayı yazıyor.
   */
  async function rozetiSina() {
    if (typeof navigator === 'undefined' || !('setAppBadge' in navigator)) {
      setRozetNotu(ROZET_DESTEKLENMIYOR);
      return;
    }
    try {
      await navigator.setAppBadge(1);
      setRozetNotu(ROZET_SINAMA_SONUC);
    } catch {
      // Çağrı reddedildi: cihaz rozeti yazmaya izin vermiyor.
      setRozetNotu(ROZET_DESTEKLENMIYOR);
    }
  }

  async function rozetiTemizle() {
    if (typeof navigator === 'undefined' || !('clearAppBadge' in navigator)) return;
    try {
      await navigator.clearAppBadge();
      setRozetNotu(null);
    } catch {
      /* yok sayılır */
    }
  }

  if (!gecerliRol || hal === null) return null;

  const r = rol;

  return (
    <Card>
      <h2 className="text-[15px] font-semibold text-ink">{BILDIRIM_BASLIK}</h2>
      <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">
        {bildirimDurumMetni(hal, r)}
      </p>

      {hal === 'kurulmali' && (
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-[14px] leading-relaxed text-ink-soft">
          {bildirimKurulumAdimlari(r).map((adim) => (
            <li key={adim}>{adim}</li>
          ))}
        </ol>
      )}

      {hal === 'kapali' && (
        <div className="mt-3">
          <Button onClick={() => void ac()} yukleniyor={yukleniyor} yuklenmeMetni="Açılıyor">
            {BILDIRIM_AC}
          </Button>
        </div>
      )}

      {hal === 'acik' && (
        <div className="mt-3">
          <Button
            tur="sade"
            onClick={() => void kapat()}
            yukleniyor={yukleniyor}
            yuklenmeMetni="Kapatılıyor"
          >
            {BILDIRIM_KAPAT}
          </Button>
        </div>
      )}

      {hata && (
        <p role="status" className="mt-3 text-[14px] leading-relaxed text-danger">
          {hata}
        </p>
      )}

      {/* ROZET SINAMASI — yalnız öğretmende ve yalnız bildirim AÇIKKEN.
          Kapalıyken rozet konuşmanın konusu değil. */}
      {r === 'ogretmen' && hal === 'acik' && (
        <div className="mt-4 border-t border-line pt-3">
          <p className="text-[14px] leading-relaxed text-muted">{ROZET_ACIKLAMA}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button tur="sade" olcu="sm" onClick={() => void rozetiSina()}>
              {ROZET_SINA}
            </Button>
            {rozetNotu && (
              <Button tur="sade" olcu="sm" onClick={() => void rozetiTemizle()}>
                {ROZET_TEMIZLE}
              </Button>
            )}
          </div>
          {rozetNotu && (
            <p role="status" className="mt-2 text-[14px] leading-relaxed text-ink-soft">
              {rozetNotu}
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
