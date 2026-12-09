import { useState } from 'react';
import { bildirimleriDurt } from '@/lib/bildirim-durt';
import { useNavigate } from 'react-router-dom';
import { SayfaBasligi } from '@/components/layout/Kabuk';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Tag } from '@/components/ui/Tag';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input } from '@/components/ui/Field';
import { AsyncBoundary } from '@/components/ui/Durumlar';
import { useToast } from '@/components/ui/toast-baglam';
import { useDosyaAc } from '@/components/DosyaAcici';
import { useOturum } from '@/hooks/oturum-baglam';
import { useVeri } from '@/hooks/useVeri';
import { silmeSebebiHatasi, silmeUyarisi } from '@/lib/yedek';
import { ortalamaYazisi } from '@/lib/odev-kiyasi-metni';
import { tarihSatiri, uzatmaEtiketi } from '@/lib/odev-tarihleri';
import { rpc } from '@/services/supabase';
import { dosyaAdresi } from '@/services/dosya';
import type { OdevSatiri, Sinif } from '@/types/api';
import { calismaMi, turAdi } from '@/lib/odev-turu';

// 0085: tarih biçimi artık `odev-tarihleri` modülünde ve yılı da yazıyor.
// Buradaki yerel `tarihYaz` yılsız yazıyordu ("5 Kasım"); öğretmenin
// isteği "geriye dönüp baktığımda" olduğu için yıl şart — ve biçimin tek
// yerde olması dört ekranın ayrışmasını imkânsız kılıyor.

/** Son tarih geçti mi? Gün bazında karşılaştırılır, saat önemsiz. */
function gecti(sonTarih: string): boolean {
  const bugun = new Date();
  bugun.setHours(0, 0, 0, 0);
  return new Date(sonTarih) < bugun;
}

/**
 * Ödev listesi.
 *
 * Taslak ve yayında ayrımı görsel olarak baskın: yayınlanmamış bir ödevi
 * yayınlanmış sanmak, sınıfın ödevden habersiz kalması demek.
 *
 * Silme onaylı: ödev silinince gönderimler de gider (ON DELETE CASCADE),
 * yani öğrencilerin emeği. Onay metni bunu açıkça söylüyor.
 */
export function Odevler() {
  const { oturum } = useOturum();
  const { bildir } = useToast();
  const dosya = useDosyaAc();
  const git = useNavigate();
  // "Süresi dolan" ayrı filtre (öğretmenin isteği: teslim süresi dolan ödev
  // "Yayında" yazmasın). Sunucu yalnız taslak/yayında ayrımını biliyor; süre
  // ayrımı aşağıda, kartın etiketiyle aynı `gecti` kuralıyla.
  // 0086: "Çalışma kağıtları" da bir filtre — öğretmenin cümlesi "ayrı
  // bir kategoride olsun". Tür süzgeci de süre süzgeci gibi İSTEMCİDE:
  // sunucu yalnız taslak/yayında ayrımını parametre olarak biliyor.
  const [filtre, setFiltre] = useState<
    'hepsi' | 'taslak' | 'yayinda' | 'suresi_dolan' | 'calisma'
  >('hepsi');
  const [sinifId, setSinifId] = useState('');
  const [silinecek, setSilinecek] = useState<OdevSatiri | null>(null);
  // 0089: gönderimi olan ödevde sebep zorunlu. Sunucu da reddediyor;
  // burada söylemek öğretmeni boşuna bir ağ turundan kurtarıyor.
  const [silmeSebebi, setSilmeSebebi] = useState('');
  const [silmeHatasi, setSilmeHatasi] = useState<string | null>(null);
  const [islemde, setIslemde] = useState(false);

  const { veri, durum, hata, yenile } = useVeri<OdevSatiri[]>(
    'odevler_listesi',
    {
      p_token: oturum?.token,
      p_sinif_id: sinifId || null,
      p_yayinda: filtre === 'hepsi' || filtre === 'calisma' ? null : filtre !== 'taslak',
    },
    (v) => v.length === 0,
  );

  const gorunen = (veri ?? []).filter((o) =>
    filtre === 'yayinda'
      ? o.yayinda && !gecti(o.son_tarih)
      : filtre === 'suresi_dolan'
        ? o.yayinda && gecti(o.son_tarih)
        : filtre === 'calisma'
          ? calismaMi(o.tur)
          : true,
  );

  const siniflar = useVeri<Sinif[]>('siniflar_listesi', {
    p_token: oturum?.token,
    p_arsiv: false,
  });

  async function yayinla(o: OdevSatiri) {
    setIslemde(true);
    try {
      await rpc('odev_yayinla', { p_token: oturum?.token, p_id: o.id });
      // Kuyruğa düşen bildirim beklemeden çıksın; düşerse süpürme gönderir.
      bildirimleriDurt();
      bildir(`${o.baslik} yayınlandı — ${o.sinif} sınıfı artık görebilir`, 'basari');
      yenile();
    } catch (e) {
      // Sunucu eksik anahtarı burada reddeder; mesajı olduğu gibi gösteriyoruz.
      bildir(e instanceof Error ? e.message : 'Yayınlanamadı.', 'hata');
    } finally {
      setIslemde(false);
    }
  }

  async function sil() {
    if (!silinecek) return;
    // Düğme KAPATILMIYOR: öğretmen bastığında neyin eksik olduğunu görsün
    // (el yazısı onayındaki kuralın aynısı).
    const sorun = silmeSebebiHatasi(silinecek.gonderim_sayisi, silmeSebebi);
    if (sorun) {
      setSilmeHatasi(sorun);
      return;
    }
    setIslemde(true);
    try {
      const sonuc = await rpc<{ silinen_gonderim?: number }>('odev_sil', {
        p_token: oturum?.token,
        p_id: silinecek.id,
        // 0089: gönderim yoksa null gidiyor — sunucu zaten sormuyor.
        p_neden: silmeSebebi.trim() || null,
      });
      const kac = sonuc?.silinen_gonderim ?? 0;
      bildir(
        kac > 0
          ? `${silinecek.baslik} silindi — ${kac} gönderim denetim izine yazıldı`
          : `${silinecek.baslik} silindi`,
      );
      setSilinecek(null);
      yenile();
    } catch (e) {
      bildir(e instanceof Error ? e.message : 'Silinemedi.', 'hata');
    } finally {
      setIslemde(false);
    }
  }

  function pdfAc(o: OdevSatiri, tur: 'odev' | 'anahtar') {
    // Yol istemcide tutulmuyor; imzalı adres her seferinde yeniden alınır.
    // Sekme dokunuş anında açılıyor (`useDosyaAc`).
    void dosya.ac(
      async () => {
        const { yol } = await rpc<{ yol: string | null }>('odev_dosya_yolu', {
          p_token: oturum?.token,
          p_id: o.id,
          p_tur: tur,
        });
        return yol ? dosyaAdresi(yol) : null;
      },
      { yokMetni: 'Bu ödevde o dosya yok.' },
    );
  }

  return (
    <>
      {dosya.yedek}
      <SayfaBasligi
        baslik="Ödevler"
        aciklama="Ödev taslak olarak kaydedilir; yayınlayana kadar öğrenci göremez."
        eylem={<Button onClick={() => git('/ogretmen/odevler/yeni')}>Yeni ödev</Button>}
      />

      {/* Sınıf filtresi: öğretmenin isteği — Öğrenciler sekmesindekiyle
          aynı desen, aynı yerde. İki ekranda iki farklı filtre olması
          öğrenilmesi gereken ikinci bir alışkanlık yaratırdı. */}
      <div className="mb-3">
        <select
          value={sinifId}
          onChange={(e) => setSinifId(e.target.value)}
          aria-label="Sınıfa göre filtrele"
          className="min-h-[44px] w-full rounded-sk-sm border border-line bg-surface px-3 text-[15px] text-ink sm:w-56"
        >
          <option value="">Tüm sınıflar</option>
          {siniflar.veri?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.ad}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Ödev filtresi">
        {(
          [
            ['hepsi', 'Hepsi'],
            ['taslak', 'Taslaklar'],
            ['yayinda', 'Yayında'],
            ['suresi_dolan', 'Süresi dolan'],
            ['calisma', 'Çalışma kağıtları'],
          ] as const
        ).map(([deger, etiket]) => (
          <button
            key={deger}
            type="button"
            onClick={() => setFiltre(deger)}
            aria-pressed={filtre === deger}
            className={
              'min-h-[44px] rounded-sk-sm border px-3 text-[14px] ' +
              'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ' +
              'focus-visible:outline-ink ' +
              (filtre === deger
                ? 'border-ink bg-ink font-semibold text-paper'
                : 'border-line bg-surface text-muted hover:border-ink-soft')
            }
          >
            {etiket}
          </button>
        ))}
      </div>

      <AsyncBoundary
        durum={durum}
        bosBaslik={filtre === 'hepsi' ? 'Henüz ödev yok' : 'Bu filtrede ödev yok'}
        bosAciklama={
          filtre === 'hepsi'
            ? 'İlk ödevinizi oluşturun. Cevap anahtarını PDF’ten çıkarabilirsiniz.'
            : 'Başka bir filtre deneyin.'
        }
        bosEylem={
          filtre === 'hepsi' ? (
            <Button onClick={() => git('/ogretmen/odevler/yeni')}>Yeni ödev</Button>
          ) : undefined
        }
        {...(hata ? { hataAciklama: hata } : {})}
        tekrarDene={yenile}
      >
        <div className="grid gap-3 lg:grid-cols-2">
          {gorunen.length === 0 && (veri?.length ?? 0) > 0 && (
            <p className="text-[14px] text-muted">Bu filtrede ödev yok.</p>
          )}
          {gorunen.map((o) => (
            <Card key={o.id} vurgu={o.yayinda ? 'yok' : 'uyari'}>
              <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  {/* Öğretmen "ödevin üzerine tıklayıp" düzenlemek istedi. */}
                  {/* `min-h-[44px]`: başlık 28 px'ti ve kartın ana dokunma
                      hedefi bu. Erişilebilirlik denetimi Ödevler ekranını
                      kapsamadığı için ölçülmemişti; kapsama alınınca çıktı. */}
                  <button
                    type="button"
                    onClick={() => git(`/ogretmen/odevler/${o.id}`)}
                    className="flex min-h-[44px] items-center text-left font-display text-[18px] font-semibold text-ink underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    {o.baslik}
                  </button>
                  <p className="text-[13px] text-muted">
                    {o.sinif}
                    {/* KARDEŞ İŞARETİ (0030). Aynı gruptaki ödevler AYRI
                        satırlar olarak duruyor — her birinin kendi gönderim
                        sayısı ve kendi ortalaması var, katlamak onları
                        gizlerdi. Bu işaret yalnız "bu ödev yalnız bu sınıfa
                        özel değil" diyor. */}
                    {o.kardesler && o.kardesler.length > 0 && (
                      <span title={[o.sinif, ...o.kardesler].join(', ')}>
                        {' · +'}
                        <span className="sk-sayi">{o.kardesler.length}</span> sınıf
                      </span>
                    )}
                    {' · '}
                    {turAdi(o.tur)}
                    {o.soru_sayisi !== null && (
                      <>
                        {' · '}
                        <span className="sk-sayi">{o.soru_sayisi}</span> soru
                      </>
                    )}
                  </p>
                </div>
                {/* TESLİM SÜRESİ DOLAN ÖDEV "YAYINDA" YAZMIYOR (öğretmenin
                    isteği). Hâlâ yayında — öğrenci görüyor, geç teslim açıksa
                    gönderebiliyor — ama öğretmen için durumu "süresi doldu". */}
                {!o.yayinda ? (
                  <Tag tur="uyari">Taslak</Tag>
                ) : gecti(o.son_tarih) ? (
                  <Tag tur="notr">Süresi doldu</Tag>
                ) : (
                  <Tag tur="basari">Yayında</Tag>
                )}
              </div>

              {/* 0085: VERİLİŞ TARİHİ DE YAZILIYOR — öğretmenin isteği
                  "geriye dönüp baktığımda". `tarihler` gelmediğinde (0085
                  henüz çalışmadıysa) satır bugünkü hâlinde kalıyor:
                  `tarihSatiri` yedeğe düşüp yalnız son teslimi yazıyor. */}
              <p data-test="odev-tarihleri" className="mb-3 text-[13px] text-muted">
                {tarihSatiri(o.tarihler, o.son_tarih)}
                {uzatmaEtiketi(o.tarihler) && (
                  <span className="text-ink"> · {uzatmaEtiketi(o.tarihler)}</span>
                )}
                {gecti(o.son_tarih) && <span className="text-danger"> · süresi doldu</span>}
                {/* Geç teslim yalnız KAPALIYKEN yazılıyor: açık olan
                    varsayılan durum, her karta not düşmek gürültü olurdu. */}
                {!o.gec_teslim && (
                  <span className="text-warning"> · geç teslim kapalı</span>
                )}
              </p>

              {/* Gönderim sayısı tıklanabilir: öğretmenin bir sonraki sorusu
                  "kim gönderdi, kim göndermedi" ve cevabı o ekranda. */}
              {o.yayinda && (
                <p className="mb-3 -mt-2">
                  <button
                    type="button"
                    onClick={() => git(`/ogretmen/odevler/${o.id}/gonderimler`)}
                    className="min-h-[44px] text-[13px] font-semibold text-link underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    <span className="sk-sayi">{o.gonderim_sayisi}</span>/
                    <span className="sk-sayi">{o.sinif_mevcudu}</span> gönderdi — kimler?
                  </button>
                </p>
              )}

              {/* Geç teslime izin vermek, gecikmeyi görmezden gelmek değil.
                  Öğretmenin isteği: geç gelen teslim listede mutlaka
                  görünsün. Sayı sunucuda hesaplanıyor. */}
              {o.gec_gonderim_sayisi > 0 && (
                <p className="mb-3 -mt-2">
                  <Tag tur="uyari">
                    <span className="sk-sayi">
                      {`${o.gec_gonderim_sayisi} gecikmeli teslim`}
                    </span>
                  </Tag>
                </p>
              )}

              {/* SINIF ORTALAMASI — yalnız süre dolduktan sonra.
                  İki sayı veriliyor çünkü ikisi farklı soruya cevap veriyor:
                  "çözenler ne yapmış" ve "sınıf nerede". Yarısı göndermemiş
                  bir sınıfta tek bir sayı yanıltıcı olurdu. Sunucu süre
                  dolmadan hiçbirini hesaplamıyor — eksik veriden ortalama
                  üretip onu "sınıfın durumu" diye göstermek yanlış olurdu. */}
              {o.ortalama_tum !== null && (
                <div className="mb-3 rounded-sk-sm bg-line-soft p-3">
                  <p className="text-[13px] font-bold text-muted">Ödev ortalaması</p>
                  {/* İKİ SAYI AYNI DÜZENDE, ADLARIYLA (öğretmenin istediği
                      sözcüklerle): biri sınıfın tamamı, biri gönderenler. */}
                  <dl className="mt-1 grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1 text-[14px]">
                    <dt className="text-ink">Sınıfın tamamı (göndermeyenler dahil)</dt>
                    <dd className="sk-sayi text-right text-[18px] font-semibold text-ink">
                      {ortalamaYazisi(o.ortalama_tum) ?? '—'}
                    </dd>
                    <dt className="text-ink">Yalnız gönderenler</dt>
                    <dd className="sk-sayi text-right text-[18px] font-semibold text-ink">
                      {ortalamaYazisi(o.ortalama_yapan) ?? '—'}
                    </dd>
                  </dl>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {o.odev_pdf_var && (
                  <Button tur="sade" olcu="sm" onClick={() => pdfAc(o, 'odev')}>
                    Soruları aç
                  </Button>
                )}
                {o.anahtar_pdf_var && (
                  <Button tur="sade" olcu="sm" onClick={() => pdfAc(o, 'anahtar')}>
                    Anahtarı aç
                  </Button>
                )}
                <Button tur="sade" olcu="sm" onClick={() => git(`/ogretmen/odevler/${o.id}`)}>
                  Düzenle
                </Button>
                {!o.yayinda && (
                  <Button olcu="sm" onClick={() => yayinla(o)} disabled={islemde}>
                    Yayınla
                  </Button>
                )}
                {/* Dolu kırmızı DEĞİL: listede her kartta bir tane olurdu ve
                    sayfa alarm panosuna dönerdi. Gerçek koruma onay
                    diyaloğunda — orada dolu kırmızı kullanılıyor. Buradaki
                    ayırt edici işaret kırmızı metin ve kenarlık. */}
                <Button
                  tur="sade"
                  olcu="sm"
                  onClick={() => setSilinecek(o)}
                  className="border-danger/40 text-danger hover:border-danger"
                >
                  Sil
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </AsyncBoundary>

      <Dialog
        acik={silinecek !== null}
        onKapat={() => {
          setSilinecek(null);
          setSilmeSebebi('');
          setSilmeHatasi(null);
        }}
        baslik="Ödevi sil"
        /* 0089: "geri alınamaz" cümlesi KALKTI — artık doğru değil.
           Silinen her gönderim tam satırıyla denetim izine yazılıyor ve
           oradan geri getirilebiliyor. Olmayan bir kesinlik söylemek,
           olmayan bir güvence vermek kadar kötü. */
        aciklama={silinecek ? silmeUyarisi(silinecek.baslik, silinecek.gonderim_sayisi) : ''}
        onayEtiketi="Sil"
        onayTuru="tehlike"
        onOnay={sil}
        onayYukleniyor={islemde}
      >
        {/* SEBEP YALNIZ GÖNDERİM VARKEN. Boş bir ödevi silmek için sebep
            istemek, öğretmeni gereksiz yere yavaşlatırdı. */}
        {silinecek && silinecek.gonderim_sayisi > 0 && (
          <Field
            etiket="Neden siliyorsunuz?"
            ipucu="Denetim izine bu sebeple yazılacak; sonradan ne olduğunu anlamanızı sağlar."
            zorunlu
            {...(silmeHatasi ? { hata: silmeHatasi } : {})}
          >
            {(k) => (
              <Input
                {...k}
                value={silmeSebebi}
                onChange={(e) => {
                  setSilmeSebebi(e.target.value);
                  setSilmeHatasi(null);
                }}
                placeholder="Yanlış sınıfa verilmiş"
              />
            )}
          </Field>
        )}
      </Dialog>
    </>
  );
}
