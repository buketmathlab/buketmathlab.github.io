import { useCallback, useEffect } from 'react';
import { useOturum } from '@/hooks/oturum-baglam';
import { rpc } from '@/services/supabase';

/**
 * UYGULAMA AÇIKSA ROZET YOK.
 *
 * Rozetin anlamı "bakmadığın bir haber var". Uygulama ekranda duruyorsa
 * o cümle yanlış: kişi zaten bakıyor. Bu yüzden kabuk göründüğü anda
 * rozet iki yerden birden siliniyor:
 *
 *   • SUNUCUDAN (`bildirim_goruldu`) — kuyruktaki görülmemiş satırlar
 *     damgalanıyor. BU ADIM OLMASAYDI, telefon kapatıldıktan sonra gelen
 *     ilk bildirim eski sayıyı yeniden yazardı: "3" diyen bir rozet,
 *     öğretmen üçünü de okumuşken.
 *   • İŞLETİM SİSTEMİNDEN (`clearAppBadge`) — ana ekrandaki sayı hemen
 *     gitsin; bir sonraki bildirime kadar beklemesin.
 *
 * NEDEN SUNUCU SAYIYOR. `getNotifications()` yalnız o anda EKRANDA DURAN
 * bildirimleri veriyor; bildirim merkezini temizleyen kişi için sıfır
 * döner, oysa haber hâlâ okunmamış. "Okunmamış" sayısını bilen tek yer
 * kuyruk (0098).
 *
 * NE ZAMAN: kabuk kurulunca ve uygulama öne geldiğinde
 * (`visibilitychange`). Aralıklı yoklama YOK — rozet kapalıyken anlamlı,
 * açıkken zaten sıfır.
 *
 * HATA SESSİZ (`useBildirimler` deseni): rozet yan bir bilgi. 0098 henüz
 * panelde çalıştırılmadıysa ya da ağ yoksa ekran eskisi gibi çalışıyor.
 */
export function useRozet(): void {
  const { oturum } = useOturum();
  const token = oturum?.token;

  const temizle = useCallback(async () => {
    if (!token) return;

    // İŞLETİM SİSTEMİ ÖNCE, SUNUCU SONRA — VE AYRI KORUMALARDA.
    // Birini ötekinin `try`ına koymak 0098'de düzeltilen kusurun aynısı
    // olurdu: sunucu çağrısı düşerse ana ekrandaki sayı hiç silinmezdi.
    if (typeof navigator !== 'undefined' && 'clearAppBadge' in navigator) {
      try {
        await navigator.clearAppBadge();
      } catch {
        /* rozet isteğe bağlı */
      }
    }

    try {
      await rpc(
        'bildirim_goruldu',
        { p_token: token },
        // Oturum düşmesin: rozet kimlik akışını yönetmemeli.
        { oturumDusurmesin: true },
      );
    } catch {
      /* 0098 henüz çalıştırılmadıysa da ekran çalışmaya devam etsin */
    }
  }, [token]);

  useEffect(() => {
    void temizle();
  }, [temizle]);

  useEffect(() => {
    const gorunurluk = () => {
      if (document.visibilityState === 'visible') void temizle();
    };
    document.addEventListener('visibilitychange', gorunurluk);
    return () => document.removeEventListener('visibilitychange', gorunurluk);
  }, [temizle]);
}
