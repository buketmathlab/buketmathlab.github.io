import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { taslakOku, taslakSil, taslakYaz } from './teslim-taslagi';

/**
 * Ölçülen olay: 9C'den bir öğrencinin 78 işareti sayfa yenilenince
 * kayboldu ve uygulama "78 boş" dedi. Buradaki her test o kaybın bir
 * yolunu kapatıyor.
 */
describe('teslim taslağı', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.useRealTimers());

  it('yazılan işaretler aynen geri geliyor — ASIL ÖLÇÜM', () => {
    taslakYaz('odev-1', { 1: 'A', 2: 'C', 78: 'E' });
    expect(taslakOku('odev-1')).toEqual({ 1: 'A', 2: 'C', 78: 'E' });
  });

  it('kaydı olmayan ödevde boş dönüyor', () => {
    expect(taslakOku('hiç-yok')).toEqual({});
  });

  it('ödevler birbirine karışmıyor', () => {
    taslakYaz('odev-1', { 1: 'A' });
    taslakYaz('odev-2', { 1: 'B' });
    expect(taslakOku('odev-1')).toEqual({ 1: 'A' });
    expect(taslakOku('odev-2')).toEqual({ 1: 'B' });
  });

  it('silinen taslak geri gelmiyor', () => {
    taslakYaz('odev-1', { 1: 'A' });
    taslakSil('odev-1');
    expect(taslakOku('odev-1')).toEqual({});
  });

  /* BÜTÜN İŞARETLER KALDIRILIRSA KAYIT DA GİDİYOR.
     Kalsaydı: öğrenci işaretlerini bilerek temizler, sayfayı açar ve
     sildikleri geri gelirdi. */
  it('boş nesne yazmak kaydı siliyor', () => {
    taslakYaz('odev-1', { 1: 'A' });
    taslakYaz('odev-1', {});
    expect(localStorage.getItem('sekiz_teslim_odev-1')).toBeNull();
  });

  it('bozuk JSON fırlatmıyor, kaydı temizliyor', () => {
    localStorage.setItem('sekiz_teslim_odev-1', '{yarım');
    expect(taslakOku('odev-1')).toEqual({});
    expect(localStorage.getItem('sekiz_teslim_odev-1')).toBeNull();
  });

  it('zaman damgası olmayan eski biçim yok sayılıyor', () => {
    localStorage.setItem('sekiz_teslim_odev-1', JSON.stringify({ cevaplar: { 1: 'A' } }));
    expect(taslakOku('odev-1')).toEqual({});
  });

  /* BAYAT TASLAK ALINMIYOR: arada ödev yeniden açılmış ya da soru iptal
     edilmiş olabilir; bir ay önceki işaretleri "senin" diye geri
     yüklemek yanlış olurdu. */
  it('30 günden eski taslak okunmuyor ve siliniyor', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    taslakYaz('odev-1', { 1: 'A' });
    vi.setSystemTime(new Date('2026-02-05T00:00:00Z'));
    expect(taslakOku('odev-1')).toEqual({});
    expect(localStorage.getItem('sekiz_teslim_odev-1')).toBeNull();
  });

  it('29 gün önceki taslak HÂLÂ okunuyor', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    taslakYaz('odev-1', { 1: 'A' });
    vi.setSystemTime(new Date('2026-01-30T00:00:00Z'));
    expect(taslakOku('odev-1')).toEqual({ 1: 'A' });
  });

  /* DEPODAN GELEN VERİ GÜVENİLİR DEĞİL. Süzgeç olmasaydı bozuk bir çift
     `odev_gonder` çağrısına kadar gidebilirdi. */
  it('bozuk girdiler süzülüyor, sağlamlar kalıyor', () => {
    localStorage.setItem(
      'sekiz_teslim_odev-1',
      JSON.stringify({
        zaman: Date.now(),
        cevaplar: { 1: 'A', 0: 'B', '-3': 'C', abc: 'D', 5: '', 7: 42, 9: 'E' },
      }),
    );
    expect(taslakOku('odev-1')).toEqual({ 1: 'A', 9: 'E' });
  });

  /* GİZLİ SEKME / SİTE VERİSİ KAPALI: okuma da yazma da fırlatır.
     Taslak tutulamaması ödev göndermeyi ENGELLEMEMELİ (Part VIII). */
  it('depolama kapalıyken hiçbir çağrı fırlatmıyor', () => {
    const patlat = () => {
      throw new Error('depolama kapalı');
    };
    const g = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(patlat);
    const s = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(patlat);
    const r = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(patlat);

    expect(() => taslakYaz('odev-1', { 1: 'A' })).not.toThrow();
    expect(taslakOku('odev-1')).toEqual({});
    expect(() => taslakSil('odev-1')).not.toThrow();

    g.mockRestore();
    s.mockRestore();
    r.mockRestore();
  });

  it('ödev kimliği boşken sessizce geçiliyor', () => {
    expect(() => taslakYaz('', { 1: 'A' })).not.toThrow();
    expect(taslakOku('')).toEqual({});
    expect(() => taslakSil('')).not.toThrow();
  });
});
