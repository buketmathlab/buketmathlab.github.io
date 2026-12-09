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
  BILDIRIM_KURULUM_ADIMLARI,
  bildirimDurumMetni,
} from '@/lib/bildirim-metni';
import { rpc } from '@/services/supabase';

/**
 * "Bildirimleri aç" kartı — öğrenci panosunun altında.
 *
 * NEDEN SEKME DEĞİL, AYARLAR EKRANI DA DEĞİL. Öğrenci kabuğunda dört
 * sekme var; beşincisi başparmak hedeflerini daraltırdı. `KodYenilemeKarti`
 * aynı soruyu daha önce cevaplamıştı: yılda bir dokunulacak bir iş,
 * panonun altında bir kart. Bildirim de öyle — bir kez açılır, bir daha
 * dokunulmaz. Bunun için ayrı bir Ayarlar ekranı açmak, o ekranın tek
 * sakini olurdu.
 *
 * -----------------------------------------------------------------------------
 * İZİN YALNIZ DOKUNUŞLA İSTENİYOR
 *
 * Sayfa açılır açılmaz `Notification.requestPermission()` çağırmak
 * teknik olarak mümkün ama iki sebeple yapılmıyor:
 *
 *   1. Tarayıcılar kullanıcı hareketi olmadan gelen izin isteğini
 *      sessizce reddediyor — yani kart kendiliğinden kendini yakardı.
 *   2. Ne için izin istendiğini okumadan karar veren öğrenci "izin
 *      verme" der ve tarayıcı BİR DAHA SORMAZ. Tek atışlık bir hakkı,
 *      açıklama okunmadan harcamak olurdu.
 *
 * Bu yüzden önce ne geleceği yazıyor, izin sonra isteniyor.
 *
 * -----------------------------------------------------------------------------
 * SERVİS İŞÇİSİ ANCAK BURADA KAYDEDİLİYOR
 *
 * Kök adreste (`sekizkyal.com/`) eski uygulama duruyor. `pwa-denetimi`
 * bugüne kadar "hiç service worker yok" diye ölçüyordu ve bunun gerekçesi
 * eski uygulamanın etkilenmemesiydi.
 *
 * Asıl güvence "yokluk" değil, KAPSAM: `/yeni/sw.js` adresinden kaydedilen
 * bir işçinin kapsamı `/yeni/` olur ve kökü kontrol etmesi tarayıcı
 * tarafından ENGELLENİR. Üstelik buradaki işçinin `fetch` dinleyicisi hiç
 * yok — hiçbir isteği karşılamıyor, hiçbir şeyi önbelleğe almıyor, yani
 * sürüm denetimini de bozamıyor.
 *
 * Yine de kayıt TEMBEL: bildirimi açmayan öğrencinin cihazında hiç
 * service worker oluşmuyor. Denetim bunların üçünü de ölçüyor.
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
  // null: henüz ölçülmedi. Ölçülmeden kart çizilmiyor ki "aç" düğmesi
  // bir an görünüp sonra kaybolmasın.
  const [hal, setHal] = useState<BildirimHali | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  const olc = useCallback(async () => {
    const ab = await mevcutAbonelik();
    setHal(bildirimHali(ortamiOlc(ab !== null)));
  }, []);

  useEffect(() => {
    let iptal = false;
    void (async () => {
      const ab = await mevcutAbonelik();
      if (!iptal) setHal(bildirimHali(ortamiOlc(ab !== null)));
    })();
    return () => {
      iptal = true;
    };
  }, []);

  async function ac() {
    setYukleniyor(true);
    setHata(null);
    try {
      if (!VAPID) throw new Error('VAPID açık anahtarı pakete girmemiş');

      const izin = await Notification.requestPermission();
      if (izin !== 'granted') {
        // Reddedilen izin bir hata değil, bir KARAR. Öğrenci "hayır"
        // dediyse ekran onu suçlamıyor, yalnız sonucu söylüyor.
        setHata(BILDIRIM_IZIN_VERILMEDI);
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
      setHata(e instanceof Error && e.message ? e.message : BILDIRIM_HATA);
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
      setHata(e instanceof Error && e.message ? e.message : BILDIRIM_HATA);
      await olc();
    } finally {
      setYukleniyor(false);
    }
  }

  if (hal === null) return null;

  return (
    <Card>
      <h2 className="text-[15px] font-semibold text-ink">{BILDIRIM_BASLIK}</h2>
      <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">
        {bildirimDurumMetni(hal)}
      </p>

      {hal === 'kurulmali' && (
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-[14px] leading-relaxed text-ink-soft">
          {BILDIRIM_KURULUM_ADIMLARI.map((adim) => (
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
    </Card>
  );
}
