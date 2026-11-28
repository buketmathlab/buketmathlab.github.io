type Props = {
  /** Piksel cinsinden kenar. 96'nın altına inilemez — aşağıdaki nota bakın. */
  boyut?: 96 | 120 | 160 | 240 | 320;
  /**
   * Okul adı mührün hemen yanında/altında GÖRÜNÜR METİN olarak varsa true
   * verin: mühür `alt=""` ile dekoratif işaretlenir. Aksi hâlde ekran
   * okuyucu okulun adını iki kez okur.
   */
  dekoratif?: boolean;
  /**
   * KÂĞIDA BASILACAK YERLERDE ZORUNLU.
   *
   * Tembel yükleme (`loading="lazy"`) görünür alanın DIŞINDAKİ görselleri
   * indirmiyor. Yazdırırken belge 28 sayfa olabiliyor ve ilk ekrandan
   * sonrası hiç yüklenmeden kâğıda basılıyor: arma boş çıkıyor.
   * Öğretmenin bildirdiği hâl buydu — *"Sol üstte okul logosu neden
   * çıkmıyor?"* — ve aynı kusur ilk çıktısında da vardı: ilk sayfalarda
   * arma yok, 25. sayfada var (ekranı kaydırdıkça yüklenmişti).
   *
   * `EwaluFigure` bu dersi daha önce almıştı; arma atlanmıştı.
   */
  acele?: boolean;
  className?: string;
};

const TAM_AD = 'Beşiktaş Arnavutköy Korkmaz Yiğit Anadolu Lisesi';

/**
 * Okul mührü.
 *
 * NEDEN BOYUT KISITLI: Mühür çok detaylı — dış halkada okul adı, içeride
 * köprü, bina, meşale, defne dalları ve "MATEMATİK" yazısı var. 48px'in
 * altında bu detaylar okunmaz hâle gelir. Mührü yeniden çizmek yasak
 * olduğuna göre (Kural 8) doğru çözüm kullanım boyutunu sınırlamaktır.
 *
 * Küçük bağlamlarda (header, favicon, avatar) okul mührü DEĞİL, SEKİZ marka
 * işareti kullanılır. Bu kural yorumla değil, tip sistemiyle uygulanır:
 * `boyut` propu 96'nın altını kabul etmez.
 *
 * Görsel, beyaz kutu zemini dairesel maskeyle kaldırılmış hâlde üretilir
 * (bkz. scripts/varliklari-isle.mjs) — çizimin kendisine dokunulmaz.
 */
export function SchoolCrest({
  boyut = 120,
  dekoratif = false,
  acele = false,
  className,
}: Props) {
  const taban = import.meta.env.BASE_URL;
  // En yakın üst çözünürlüğü seç, retina için 2 kat pay bırak.
  const kaynak = boyut <= 128 ? 256 : boyut <= 256 ? 512 : 1024;

  return (
    <img
      src={`${taban}marka/okul-muhru-${kaynak}.webp`}
      width={boyut}
      height={boyut}
      alt={dekoratif ? '' : TAM_AD}
      aria-hidden={dekoratif || undefined}
      loading={acele ? 'eager' : 'lazy'}
      decoding={acele ? 'sync' : 'async'}
      className={className}
      style={{ width: boyut, height: boyut, display: 'block' }}
    />
  );
}
