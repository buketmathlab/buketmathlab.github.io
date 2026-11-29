import { describe, expect, it } from 'vitest';
import { SLOGAN } from './marka-metni';

/**
 * Slogan `docs/tasarim-sistemi.md`in BAĞLAYICI yazım kuralına tabi.
 * Kural belgede duruyor; bu dosya onu KODDA tutuyor — yoksa bir tur
 * sonra "daha anlaşılır olsun" diye şekil anlatan bir varyant
 * sessizce girebilir.
 */
describe('SLOGAN', () => {
  it('öğretmenin seçtiği yazım', () => {
    expect(SLOGAN).toBe("SEKİZ'den sonsuza");
  });

  /**
   * YASAK OLAN ŞEKİL İDDİASI.
   *
   * Belgenin kuralı: ismin matematiksel çağrışımı bir ŞEKİL BİLGİSİ
   * olarak anlatılmaz. Amaç okuyucuya geometri öğretmek değil, ismin
   * çağrışımını eğitim felsefesine çevirmek.
   */
  it('şekil iddiası taşımıyor', () => {
    const d = SLOGAN.toLocaleLowerCase('tr');
    for (const yasak of [
      'yan yat',
      'yan çevir',
      'sonsuzluk işareti',
      'sonsuzluk sembolü',
      'şeklinden',
      'dönüşür',
    ]) {
      expect(d).not.toContain(yasak);
    }
  });

  /**
   * KLİŞE YASAĞI — belgenin kendi listesi.
   * "Şiirsel olmaya çalışırken yapaylaşmak, hiç denememekten kötüdür."
   */
  it('yasaklı klişeleri barındırmıyor', () => {
    const d = SLOGAN.toLocaleLowerCase('tr');
    for (const klise of ['ufukların ötesi', 'sınırsız yolculuk', 'keşifler evreni']) {
      expect(d).not.toContain(klise);
    }
  });

  it('marka adını ürünün yazdığı gibi, büyük harfle yazıyor', () => {
    expect(SLOGAN).toContain('SEKİZ');
  });

  it('kesme işareti düz — ürünün geri kalanıyla aynı', () => {
    // Tipografik kesme (U+2019) aynı ekranda iki ayrı yazım demek olurdu.
    expect(SLOGAN).not.toContain('’');
    expect(SLOGAN).toContain("'");
  });

  it('bir slogan uzunluğunda — imza satırına sığıyor', () => {
    expect(SLOGAN.length).toBeLessThanOrEqual(32);
  });
});
