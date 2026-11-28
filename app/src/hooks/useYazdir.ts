import { useCallback } from 'react';

import { useToast } from '@/components/ui/toast-baglam';
import {
  TARAYICIDA_AC,
  YAZDIRMA_ENGELI,
  tarayicidaAc,
  yazdirmaEngelliMi,
} from '@/lib/yazdirma-ortami';

/**
 * ÜRÜNDEKİ TEK YAZDIRMA KAPISI.
 *
 * `window.print()` doğrudan çağrılmaz; yedi ekranın hepsi buradan geçer.
 * Sebebi `yazdirma-ortami.ts`de yazılı: ana ekrana eklenmiş uygulamada
 * `window.print()` sessizce hiçbir şey yapmıyor ve öğretmen "düğmeye
 * basıyorum, bir şey açılmıyor" diyor. Sessizlik kabul edilemez — artık
 * o durumda nedenini ve çözümü söyleyen bir bildirim çıkıyor.
 *
 * `hazirla`, basılacak bölümü seçen ekranlar için (SinifYazdirma üç ayrı
 * bölümden birini basıyor). Hazırlık YALNIZ yazdırma gerçekten
 * açılacaksa koşar; engelliyken ekranın durumunu boşuna değiştirmenin
 * anlamı yok.
 *
 * Bir çizim beklemek şart: `print()` aynı karede çağrılırsa tarayıcı
 * ESKİ ağacı basar ve öbür bölüm kâğıda çıkar. İki `requestAnimationFrame`
 * — biri durumu uygular, ikincisi düzeni alır.
 */
export function useYazdir(): (hazirla?: () => void) => void {
  const { bildir } = useToast();

  return useCallback(
    (hazirla?: () => void) => {
      if (yazdirmaEngelliMi()) {
        // Uyarı bir İŞ bırakmıyor: düğme aynı sayfayı tarayıcıda açıyor.
        bildir(YAZDIRMA_ENGELI, 'hata', {
          etiket: TARAYICIDA_AC,
          calistir: tarayicidaAc,
        });
        return;
      }
      if (!hazirla) {
        window.print();
        return;
      }
      hazirla();
      requestAnimationFrame(() => {
        requestAnimationFrame(() => window.print());
      });
    },
    [bildir],
  );
}
