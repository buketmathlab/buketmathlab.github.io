/**
 * Kartın hangi hâli göstereceği — saf karar.
 *
 * Bu testlerin varlık sebebi, iOS'un davranışını TARAYICIDA ölçemiyor
 * olmamız: bu konteynerde iPhone yok. Kararı saf bir fonksiyona
 * ayırmak, en azından mantığın her kolunu ölçülebilir kılıyor.
 */
import { describe, it, expect } from 'vitest';
import { anahtariBaytaCevir, bildirimHali } from './bildirim-ortami';

const temel = {
  navStandalone: undefined as unknown,
  pushVar: true,
  izin: 'default' as NotificationPermission | null,
  abone: false,
};

describe('bildirimHali', () => {
  it('iOS Safari sekmesinde (push yok, standalone tanımlı) kurulum istiyor', () => {
    // `standalone` özelliği YALNIZ iOS Safari'de tanımlı; false olması
    // "iPhone'da ama ana ekrana eklenmemiş" demek.
    expect(bildirimHali({ ...temel, pushVar: false, navStandalone: false })).toBe('kurulmali');
  });

  it('ana ekrana EKLENMİŞ ama push yoksa kurulum demiyor', () => {
    // standalone true + push yok: eski bir iOS sürümü. Kuruluma
    // yönlendirmek, zaten yapılmış bir işi tekrar istemek olurdu —
    // öğrenci çözümsüz bir döngüye girerdi.
    expect(bildirimHali({ ...temel, pushVar: false, navStandalone: true })).toBe(
      'desteklenmiyor',
    );
  });

  it('standalone hiç tanımlı değilse ve push yoksa desteklenmiyor', () => {
    // iOS dışı bir tarayıcı: ana ekrana eklemek bir şey çözmez.
    expect(bildirimHali({ ...temel, pushVar: false, navStandalone: undefined })).toBe(
      'desteklenmiyor',
    );
  });

  it('izin reddedilmişse abone olsa bile reddedildi', () => {
    // Tarayıcı bir daha sormaz; "aç" düğmesi göstermek ölü düğme olurdu.
    expect(bildirimHali({ ...temel, izin: 'denied', abone: true })).toBe('reddedildi');
  });

  it('izin verilmiş ve abonelik varsa açık', () => {
    expect(bildirimHali({ ...temel, izin: 'granted', abone: true })).toBe('acik');
  });

  it('izin verilmiş ama abonelik yoksa kapalı', () => {
    // Öğrenci başka bir cihazda açmış olabilir; bu cihazda kapalı.
    expect(bildirimHali({ ...temel, izin: 'granted', abone: false })).toBe('kapali');
  });

  it('push desteği sorusu izin sorusundan ÖNCE geliyor', () => {
    // Ters sırada sorulsaydı, Notification API'si olmayan bir tarayıcıda
    // `izin` okunmaya çalışılırdı.
    expect(bildirimHali({ ...temel, pushVar: false, izin: 'denied', navStandalone: false })).toBe(
      'kurulmali',
    );
  });
});

describe('anahtariBaytaCevir', () => {
  it('base64url çözüyor ve uzunluğu koruyor', () => {
    // Gerçek VAPID açık anahtarı 65 bayt (sıkıştırılmamış P-256 noktası).
    const anahtar =
      'BAUmWJIM56xF5tG7r9P3vzfmoYkBRBP_gwOMqXrQDSR9KO9KULM-zTsMkoVKeNFe8LEGwzaTBctdJAFp15gYtVU';
    const bayt = anahtariBaytaCevir(anahtar);
    expect(bayt.length).toBe(65);
    // Sıkıştırılmamış nokta her zaman 0x04 ile başlar.
    expect(bayt[0]).toBe(0x04);
  });

  it('base64url karakterlerini (- ve _) çeviriyor', () => {
    // Düz base64 çözücüye verilse bu iki karakter hata verirdi.
    expect(() => anahtariBaytaCevir('a-b_cd')).not.toThrow();
  });
});
