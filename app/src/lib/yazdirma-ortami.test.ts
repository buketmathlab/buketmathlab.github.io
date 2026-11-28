import { describe, expect, it } from 'vitest';
import { uygulamaKipinde, YAZDIRMA_ENGELI, yazdirmaEngelliMi } from './yazdirma-ortami';

/**
 * Bu testlerin derdi iki yanlıştan kaçınmak:
 *
 *  1. ENGELİ KAÇIRMAK — ana ekrana eklenmiş uygulamada uyarı çıkmazsa
 *     öğretmen yine sessiz bir düğmeye basar.
 *  2. YANLIŞ YERDE ENGELLEMEK — yazdırmanın ÇALIŞTIĞI bir tarayıcıda
 *     "çalışmıyor" demek, hiç uyarmamaktan kötü.
 *
 * İkincisi bu dosyadaki testlerin çoğunu açıklıyor.
 */

describe('uygulamaKipinde', () => {
  it('iOS/iPadOS ana ekran uygulaması (navigator.standalone === true) engellenir', () => {
    expect(uygulamaKipinde(true)).toBe(true);
  });

  it('Safari sekmesi (false) engellenmez', () => {
    expect(uygulamaKipinde(false)).toBe(false);
  });

  it('Safari dışı tarayıcı (alan hiç yok) engellenmez', () => {
    // Chrome, Firefox, Edge: `navigator.standalone` tanımsız.
    expect(uygulamaKipinde(undefined)).toBe(false);
  });

  /**
   * KARAR TUTANAĞI — masaüstü PWA engellenmemeli.
   *
   * `matchMedia('(display-mode: standalone)')` kullanmak cazipti; o sorgu
   * masaüstü Chrome/Edge'de kurulmuş bir PWA'da da `true` döner, oysa
   * orada `window.print()` ÇALIŞIR. Tespit yalnız `navigator.standalone`
   * ile yapılıyor; bu test o kararı kilitliyor.
   */
  it('display-mode sorgusu ölçüte GİRMEZ: tek girdi navigator.standalone', () => {
    expect(uygulamaKipinde.length).toBe(1);
  });

  /**
   * Gerçek bir tarayıcıda görülmüş değerler değil ama bir gün `standalone`
   * "yes"/1 gibi doğruya benzer bir şeye dönerse, sessizce engel koymak
   * yerine engellemeden geçmeyi seçiyoruz: yanlış uyarı daha pahalı.
   */
  it('doğruya benzeyen ama true olmayan değerler engellemez', () => {
    expect(uygulamaKipinde(1)).toBe(false);
    expect(uygulamaKipinde('true')).toBe(false);
    expect(uygulamaKipinde('yes')).toBe(false);
    expect(uygulamaKipinde(null)).toBe(false);
  });
});

describe('yazdirmaEngelliMi', () => {
  it('standalone alanı olmayan ortamda (testler, sunucu) engel yok', () => {
    expect(yazdirmaEngelliMi()).toBe(false);
  });

  it('navigator.standalone true ise engelli', () => {
    const n = window.navigator as Navigator & { standalone?: unknown };
    const once = n.standalone;
    try {
      Object.defineProperty(n, 'standalone', { value: true, configurable: true });
      expect(yazdirmaEngelliMi()).toBe(true);
    } finally {
      if (once === undefined) {
        delete (n as { standalone?: unknown }).standalone;
      } else {
        Object.defineProperty(n, 'standalone', { value: once, configurable: true });
      }
    }
  });
});

describe('YAZDIRMA_ENGELI', () => {
  it('yalnız sorunu değil ÇÖZÜMÜ de söyler', () => {
    // "Çalışmıyor" demek yetmez; öğretmen ne yapacağını bilmeli.
    expect(YAZDIRMA_ENGELI).toContain('sekizkyal.com');
    expect(YAZDIRMA_ENGELI.toLocaleLowerCase('tr')).toContain('tarayıcı');
  });

  it('suçu öğretmene atmaz, bir şey yapmasını istemekle kalır', () => {
    const d = YAZDIRMA_ENGELI.toLocaleLowerCase('tr');
    for (const yasak of ['hata', 'geçersiz', 'yapamazsınız', 'yanlış']) {
      expect(d).not.toContain(yasak);
    }
  });

  it('bildirim şeridinde okunabilecek uzunlukta', () => {
    expect(YAZDIRMA_ENGELI.length).toBeLessThanOrEqual(160);
  });
});
