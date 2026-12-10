import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { SekizWordmark } from '@/components/brand/SekizWordmark';
import { Button } from '@/components/ui/Button';
import { DenemeSeridi } from '@/components/layout/DenemeSeridi';
import { SekmeCubugu, type SekmeTanim } from '@/components/layout/SekmeCubugu';
import { SEKME_IKON } from '@/components/layout/sekme-ikonlari';
import { OnamEkrani } from '@/features/veli/OnamEkrani';
import { useKendiOzet } from '@/hooks/useKendiOzet';
import { useOturum } from '@/hooks/oturum-baglam';
import { useRozet } from '@/hooks/useRozet';

/**
 * Veli kabuğu.
 *
 * Öğrenci kabuğuyla aynı yapı, tek farkla: başlıkta çocuğun adının yanında
 * **"velisi"** yazıyor. Ortak bir cihazda veli ve öğrenci aynı adı görüyor;
 * hangi hesapta olduğunu bilmeden mesaj yazmak yanlış yere gider — ve
 * 0025'ten sonra bu iki AYRI yazışma demek.
 *
 * ÖDEMELER SEKMESİ YALNIZ ÖZEL DERSTE. Okul velisinde sekme hiç
 * çizilmiyor: okul öğrencisinde ödeme kavramı yok ve boş bir "Ödemeler"
 * sekmesi göstermek, veli panelinde bir kez yaptığımız hatanın aynısı
 * olurdu. Sekmenin çıkmaması bir GÖRÜNÜRLÜK tercihi; asıl sınır sunucuda:
 * `veli_paneli` okul öğrencisinde `odemeler` dizisini boş döndürüyor.
 */
export function VeliKabuk() {
  const { oturum, cikisYap } = useOturum();
  const ogrenci = oturum?.ogrenci;
  const ozet = useKendiOzet('veli_paneli');
  // Uygulama ekranda: ana ekran rozeti sıfırlanıyor (0098).
  useRozet();

  // 0034 — ONAM KAPISI.
  //
  // `ozet.onam_gerekli` sunucudan geliyor; burada yeniden karar
  // verilmiyor. Onaylandığı anda bu yerel bayrak açılıyor ki veli, kabuk
  // özeti bir sonraki rota değişiminde tazelenene kadar beklemesin.
  const [yeniOnaylandi, setYeniOnaylandi] = useState(false);
  const onamBekliyor = ozet.onam_gerekli && !yeniOnaylandi;

  const sekmeler: SekmeTanim[] = [
    { yol: '/veli', etiket: 'Pano', ikon: SEKME_IKON.pano, sonu: true },
    { yol: '/veli/odevler', etiket: 'Ödevler', ikon: SEKME_IKON.odev },
    { yol: '/veli/konular', etiket: 'Konular', ikon: SEKME_IKON.karne },
    ...(ozet.tur === 'ozel'
      ? [
          {
            yol: '/veli/odemeler',
            etiket: 'Ödemeler',
            ikon: SEKME_IKON.odeme,
          },
        ]
      : []),
    {
      yol: '/veli/mesajlar',
      etiket: 'Mesajlar',
      ikon: SEKME_IKON.mesaj,
      rozet: ozet.okunmamis_mesaj,
      rozetAdi: (n) => `${n} okunmamış mesaj`,
    },
  ];

  return (
    <div className="min-h-dvh">
      {/* Yalnız sahibin tek tıkla açtığı deneme oturumunda görünür. */}
      <DenemeSeridi />
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex w-full max-w-[880px] items-center justify-between gap-3 px-4 py-3">
          <SekizWordmark boyut="sm" bicim="sade" />
          <div className="flex min-w-0 items-center gap-3">
            {ogrenci && (
              <p className="min-w-0 text-right text-[13px] leading-tight">
                <span className="block font-semibold text-ink">{ogrenci.ad}</span>
                <span className="block text-muted">
                  {ogrenci.sinif ? `${ogrenci.sinif} · velisi` : 'velisi'}
                </span>
              </p>
            )}
            <Button tur="sade" olcu="sm" onClick={cikisYap}>
              Çıkış
            </Button>
          </div>
        </div>
      </header>

      {/* ONAM BEKLERKEN SEKME YOK. Kapının kararı sunucuda; burada sadece
          kapalı bir kapının önünde sekme çubuğu göstermemek var — dokunulsa
          da her uç 42501 verirdi. */}
      {!onamBekliyor && (
        <div className="mx-auto hidden w-full max-w-[880px] px-4 lg:block">
          <SekmeCubugu sekmeler={sekmeler} bicim="yatay" />
        </div>
      )}

      {/* ALT BOŞLUK = ALT ÇUBUK + GÜVENLİ ALAN. Önceden `sk-alt-guvenli`
          (padding-bottom: env(safe-area-inset-bottom)) ile `pb-28` aynı
          öğedeydi ve utilities katmanında sonra geldiği için `pb-28`'i
          EZİYORDU: alt boşluk 0 px oldu, sayfanın son 57 px'i alt çubuğun
          altında kaldı. Ödev sayfasında orada "Ödevi gönder" duruyor —
          öğrenci düğmeye basarken alt çubuğa dokunup sayfadan çıkabiliyor,
          işaretlediği cevaplar kayboluyordu (ölçüldü; bir öğrencinin
          cevapları boş gitti). İkisi tek hesapta. */}
      <main className="mx-auto w-full max-w-[880px] px-4 pb-[calc(7rem+env(safe-area-inset-bottom,0px))] pt-6 lg:pb-10">
        {/* İlk yanıt gelene kadar hiçbir şey çizilmiyor: onam bekleyen
            veliye önce sekmeleri gösterip sonra onam ekranına atlamak
            ekranı titretirdi. */}
        {!ozet.hazir ? null : onamBekliyor ? (
          <OnamEkrani onaylandi={() => setYeniOnaylandi(true)} />
        ) : (
          <Outlet />
        )}
      </main>

      {!onamBekliyor && (
        <SekmeCubugu sekmeler={sekmeler} bicim="alt" className="lg:hidden" />
      )}
    </div>
  );
}
