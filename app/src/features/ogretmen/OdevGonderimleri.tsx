import { useState } from 'react';
import { bildirimleriDurt } from '@/lib/bildirim-durt';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { KonuListesi, SoruNumaralari } from '@/components/ui/KonuListesi';
import { Tag } from '@/components/ui/Tag';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { AsyncBoundary } from '@/components/ui/Durumlar';
import { useToast } from '@/components/ui/toast-baglam';
import { useOturum } from '@/hooks/oturum-baglam';
import { useVeri } from '@/hooks/useVeri';
import { rpc } from '@/services/supabase';
import { CozumDugmesi } from './CozumDugmesi';
import { YoneticiPuanDuzeltme } from './YoneticiPuanDuzeltme';
import { GonderimiYenidenAc } from './GonderimiYenidenAc';
import { useBenKimim } from '@/hooks/useBenKimim';
import { EkSureVer } from './EkSureVer';
import * as EK_SURE from '@/lib/ek-sure-metni';
import { ekSureEtiketi } from '@/lib/iptal-metni';
import {
  gondermeyenlerAciklamasi,
  ogretmenDurumu,
  yenidenAcmaSatiri,
} from '@/lib/yeniden-acma-metni';
import { duzeltmeIsareti } from '@/lib/puan-duzeltme';
import { sureDurumu } from '@/lib/son-tarih';
import type { OdevGonderimleri as Veri, GonderimSatiri } from '@/types/api';
import { gonderimDurumu, puanlanirMi, turAdi } from '@/lib/odev-turu';

const TARIH = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Bir ödevin gönderim takibi ve açık uçlu puanlama ekranı.
 *
 * ÜÇ GRUP, BU SIRADA — sıralama öğretmenin bir sonraki işine göre:
 *   1. Puan bekliyor   → asıl iş burada, açık uçlu gönderimler
 *   2. Göndermeyenler  → takip edilecek öğrenciler
 *   3. Gönderenler     → bilgi; puanı ve gecikmesi görünür
 *
 * Liste SINIFIN TAMAMINI taşıyor (sunucu böyle döndürüyor): "kim göndermedi"
 * sorusu bu ekranın var oluş sebeplerinden biri, yalnız bir sayı vermek onu
 * cevapsız bırakırdı.
 *
 * PUANI ÖĞRETMEN VERİR. Açık uçlu cevaba sistem puan önermiyor (Kural 5);
 * ekran yalnız fotoğrafı açar ve öğretmenin girdiği puanı sunucuya iletir.
 */
export function OdevGonderimleri() {
  const { id = '' } = useParams();
  const { oturum } = useOturum();
  const git = useNavigate();
  // PUAN DÜZELTME YALNIZ SAHİPTE (0055) — kendi oturumunda ya da bir
  // öğretmenin hesabına vekâletle geçmişken (`vekil` hep sahiptir). Bu
  // yalnız düğmenin görünürlüğü; yetki `puan_duzelt`'te, sunucuda.
  const { ben } = useBenKimim();
  const yoneticiMi = !!ben && (ben.sahip || ben.vekil !== null);

  const { veri, durum, hata, yenile } = useVeri<Veri>('odev_gonderimleri', {
    p_token: oturum?.token,
    p_id: id,
  });

  const satirlar = veri?.satirlar ?? [];
  const bekleyen = satirlar.filter((s) => s.gonderdi && s.durum === 'incelemede');
  const gondermeyen = satirlar.filter((s) => !s.gonderdi);
  const gonderen = satirlar.filter((s) => s.gonderdi && s.durum !== 'incelemede');

  // 0084: göndermeyenlerden seçilenler. Liste yenilenince seçim
  // temizleniyor — ek süre verilen öğrenci hâlâ işaretli kalsaydı
  // öğretmen ikinci kez verdiğini sanmadan verirdi.
  const [ekSureSecimi, setEkSureSecimi] = useState<string[]>([]);
  const [ekSureAcik, setEkSureAcik] = useState(false);

  return (
    <>
      <div className="mb-4">
        <Button tur="sade" olcu="sm" onClick={() => git('/ogretmen/odevler')}>
          ← Ödevler
        </Button>
      </div>

      <AsyncBoundary
        durum={durum}
        bosBaslik="Gönderim bilgisi yok"
        bosAciklama="Bu ödev silinmiş olabilir."
        {...(hata ? { hataAciklama: hata } : {})}
        tekrarDene={yenile}
      >
        {veri && (
          <>
            <div className="mb-5">
              <h1 className="font-display text-[24px] font-semibold text-ink">
                {veri.odev.baslik}
              </h1>
              <p className="mt-1 text-[14px] text-muted">
                {veri.odev.sinif} · {turAdi(veri.odev.tur)} ·{' '}
                {sureDurumu(veri.odev.son_tarih).metin}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Tag tur={veri.ozet.gonderen === veri.ozet.mevcut ? 'basari' : 'notr'}>
                  <span className="sk-sayi">
                    {`${veri.ozet.gonderen}/${veri.ozet.mevcut} gönderdi`}
                  </span>
                </Tag>
                {veri.ozet.gecikmeli > 0 && (
                  <Tag tur="uyari">
                    <span className="sk-sayi">{`${veri.ozet.gecikmeli} gecikmeli`}</span>
                  </Tag>
                )}
                {veri.ozet.puan_bekleyen > 0 && (
                  <Tag tur="bilgi">
                    <span className="sk-sayi">{`${veri.ozet.puan_bekleyen} puan bekliyor`}</span>
                  </Tag>
                )}
              </div>
            </div>

            {/* SINIFIN KONU ÖZETİ. Öğretmenin bir sonraki dersini planlarken
                bakacağı yer burası: otuz öğrencinin analizini tek tek okumak
                yerine sınıf hangi konuda takıldı, tek bakışta. Sunucuda
                toplanıyor — aksi hâlde otuz öğrencinin cevapları tarayıcıya
                inerdi. */}
            {(veri.konu_ozeti ?? []).length > 0 && (
              <Card className="mb-4">
                <KonuListesi analiz={veri.konu_ozeti ?? []} ses="ucuncu" />
              </Card>
            )}

            {bekleyen.length > 0 && (
              <Bolum baslik="Puan bekliyor" aciklama="Açık uçlu gönderimler. Puanı siz verirsiniz.">
                {bekleyen.map((s) => (
                  <Puanlama
                    key={s.ogrenci_id}
                    satir={s}
                    onKaydedildi={yenile}
                    token={oturum?.token ?? ''}
                  />
                ))}
              </Bolum>
            )}

            {gondermeyen.length > 0 && (
              <Bolum
                baslik={`Göndermeyenler (${gondermeyen.length})`}
                /* 0090: BU CÜMLE YENİDEN AÇILMIŞ ÖĞRENCİ İÇİN YANLIŞTI.
                   Öğretmen tam buna bakıp veliye ödevin yapılmadığını
                   söyleyecekti; oysa öğrenci göndermişti ve puanı
                   hesaplanmıştı. Sayım değişmiyor, cümle değişiyor. */
                aciklama={gondermeyenlerAciklamasi(
                  gondermeyen.filter((s) => s.yeniden_acma?.zaman).length,
                )}
              >
                <Card>
                  <ul className="divide-y divide-line">
                    {gondermeyen.map((s) => (
                      <li
                        key={s.ogrenci_id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2 text-[15px] text-ink first:pt-0 last:pb-0"
                      >
                        {/* 0084: ÇOKLU SEÇİM (öğretmenin kararı). Kutu
                            yalnız BURADA — gönderen öğrenciye ek süre
                            vermek işe yaramaz, sunucu da reddediyor. */}
                        <label className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2">
                          <input
                            type="checkbox"
                            className="size-5 shrink-0 accent-ink"
                            data-test="ek-sure-kutusu"
                            checked={ekSureSecimi.includes(s.ogrenci_id)}
                            onChange={() =>
                              setEkSureSecimi((y) =>
                                y.includes(s.ogrenci_id)
                                  ? y.filter((x) => x !== s.ogrenci_id)
                                  : [...y, s.ogrenci_id],
                              )
                            }
                          />
                          <span className="min-w-0">{s.ogrenci}</span>
                        </label>
                        {/* GÖNDERİMİ İPTAL EDİLEN ÖĞRENCİ BURADA (0081):
                            iptalde satır siliniyor, öğrenci bu listeye
                            düşüyor. Ek süre yazılmazsa öğretmen kendi
                            verdiği tarihi hiçbir yerde göremezdi. */}
                        <EkSure tarih={s.ek_sure} />
                        {/* 0090: "göndermedi" ARTIK YALNIZ BAŞINA
                            DURMUYOR. Yeniden açma gönderimi siliyor
                            (0081); bilgi denetim izinde duruyordu ve
                            ekranda yoktu.

                            ETİKET DE CÜMLE DE KENDİ SATIRINDA
                            (`basis-full`). İlk yazımda etiket adın yanına
                            konmuştu ve ÖLÇÜM gösterdi: iki etiket yan yana
                            gelince uzun ad sıkışıp etiketlerin ALTINDA
                            kalıyordu. Ad okunamayan bir listenin ek süre
                            kutusu da işe yaramaz. */}
                        <div className="basis-full">
                          <YenidenAcmaSatiri satir={s} />
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    <Button
                      tur="sade"
                      olcu="sm"
                      disabled={ekSureSecimi.length === 0}
                      onClick={() => setEkSureAcik(true)}
                    >
                      {EK_SURE.BASLIK}
                    </Button>
                    {EK_SURE.secimSayaci(ekSureSecimi.length) && (
                      <span className="text-[13px] text-muted" data-test="ek-sure-sayaci">
                        {EK_SURE.secimSayaci(ekSureSecimi.length)}
                      </span>
                    )}
                  </div>
                </Card>
              </Bolum>
            )}

            {gonderen.length > 0 && (
              <Bolum baslik={`Gönderenler (${gonderen.length})`}>
                <div className="grid gap-2">
                  {gonderen.map((s) => (
                    <Card key={s.ogrenci_id}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{s.ogrenci}</p>
                          {s.zaman && (
                            <p className="text-[13px] text-muted">
                              {TARIH.format(new Date(s.zaman))}
                            </p>
                          )}
                          {s.dogru !== null && (
                            <p className="mt-1 text-[13px] text-muted">
                              <span className="sk-sayi">{s.dogru}</span> doğru ·{' '}
                              <span className="sk-sayi">{s.yanlis}</span> yanlış ·{' '}
                              <span className="sk-sayi">{s.bos}</span> boş
                            </p>
                          )}
                          {/* HANGİ SORULAR — öğretmenin isteği. "4 yanlış"
                              hangi öğrenciyle neyi konuşacağını söylemez;
                              "3, 7, 9 yanlış" söyler. */}
                          {((s.yanlis_sorular ?? []).length > 0 ||
                            (s.bos_sorular ?? []).length > 0) && (
                            <div className="mt-1">
                              <SoruNumaralari
                                yanlis={s.yanlis_sorular ?? []}
                                bos={s.bos_sorular ?? []}
                              />
                            </div>
                          )}
                          {s.ogretmen_yorum && (
                            <p className="mt-1 text-[13px] text-muted">
                              Notunuz: {s.ogretmen_yorum}
                            </p>
                          )}
                          {/* 0090: YENİDEN GÖNDERDİKTEN SONRA DA GEÇMİŞ
                              YAZILIYOR. Öğretmen elindeki puanın ikinci
                              gönderimin puanı olduğunu bilmeli; birinciyi
                              kendisi iptal etti. */}
                          <YenidenAcmaSatiri satir={s} />
                        </div>
                        <div className="flex flex-wrap justify-end gap-1">
                          {s.gecikmeli && <Tag tur="uyari">Gecikmeli</Tag>}
                          <EkSure tarih={s.ek_sure} />
                          {/* 0086: ÇALIŞMA KAĞIDINDA PUAN ETİKETİ YOK.
                              Süzgeçsiz hâlde "— puan" yazıyordu; olmayan
                              bir puanın yerine tire koymak, öğretmene
                              "puan bekliyor" dedirtirdi. */}
                          {puanlanirMi(veri.odev.tur) ? (
                            <Tag tur="basari">
                              <span className="sk-sayi">
                                {`${s.ogretmen_puan ?? s.puan ?? '—'} puan`}
                              </span>
                            </Tag>
                          ) : (
                            <Tag tur="basari">{gonderimDurumu(true)}</Tag>
                          )}
                          {s.duzeltildi && <Tag tur="bilgi">Yönetici düzeltti</Tag>}
                        </div>
                      </div>
                      {/* İŞARET + SEBEP (0055): öğretmen puanın neden
                          değiştiğini bilsin. Öğrenci ve veli görmüyor. */}
                      {s.duzeltildi && (
                        <p className="mt-2 text-[13px] text-muted">
                          {duzeltmeIsareti(s.duzeltme_nedeni)}
                        </p>
                      )}
                      {s.gonderim_id && s.foto_var && (
                        <div className="mt-3">
                          <CozumDugmesi gonderimId={s.gonderim_id} />
                        </div>
                      )}
                      {yoneticiMi && s.gonderim_id && (
                        <div className="mt-2 flex flex-wrap items-start gap-2">
                          {/* 0086: çalışma kağıdında puan düzeltme yok.
                              Sunucu zaten reddediyor (`puan_duzelt`);
                              düğmeyi çizmek öğretmeni çalışmayan bir
                              yola sokardı. */}
                          {puanlanirMi(veri.odev.tur) && (
                            <YoneticiPuanDuzeltme
                              gonderimId={s.gonderim_id}
                              mevcutPuan={s.ogretmen_puan ?? s.puan}
                              onKaydedildi={yenile}
                            />
                          )}
                          {/* YENİDEN AÇMA (0056) — puan düzeltme gibi yalnız
                              sahipte. Cevaplar boş kaydedilmiş bir öğrenci
                              mağdur olmasın: ödevi baştan gönderebilsin. */}
                          <GonderimiYenidenAc
                            gonderimId={s.gonderim_id}
                            ogrenci={s.ogrenci}
                            odev={veri.odev.baslik}
                            puan={s.ogretmen_puan ?? s.puan}
                            dogru={s.dogru}
                            yanlis={s.yanlis}
                            bos={s.bos}
                            zaman={s.zaman}
                            onAcildi={yenile}
                          />
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              </Bolum>
            )}
            {/* 0084 — EK SÜRE DİYALOĞU. Ödevin adı önizlemeye giriyor. */}
            <EkSureVer
              acik={ekSureAcik}
              onKapat={() => setEkSureAcik(false)}
              odevId={id}
              odev={veri.odev.baslik}
              secilenler={gondermeyen
                .filter((s) => ekSureSecimi.includes(s.ogrenci_id))
                .map((s) => ({ id: s.ogrenci_id, ad: s.ogrenci }))}
              onVerildi={() => {
                setEkSureSecimi([]);
                yenile();
              }}
            />
          </>
        )}
      </AsyncBoundary>
    </>
  );
}

function Bolum({
  baslik,
  aciklama,
  children,
}: {
  baslik: string;
  aciklama?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-6">
      <h2 className="font-display text-[18px] font-semibold text-ink">{baslik}</h2>
      {aciklama && <p className="mb-3 text-[13px] text-muted">{aciklama}</p>}
      {!aciklama && <div className="mb-3" />}
      {children}
    </section>
  );
}

/**
 * "ek süre verildi · 25 Ekim 2026" (0081).
 *
 * `Gecikmeli` DAMGASININ YERİNE GEÇMİYOR, YANINDA DURUYOR: öğrenci sınıfın
 * son tarihini gerçekten kaçırdı ve kayıt dürüst kalıyor — ama sebebi de
 * görünüyor. Tarih yoksa hiçbir şey çizilmiyor; 0081 çalışmamış sunucuda
 * alan hiç gelmiyor.
 */
function EkSure({ tarih }: { tarih: string | null | undefined }) {
  const etiket = ekSureEtiketi(tarih);
  if (etiket === null) return null;
  return (
    <Tag tur="bilgi">
      <span data-test="ek-sure" className="whitespace-nowrap">
        {etiket}
      </span>
    </Tag>
  );
}

/**
 * "Yeniden açıldı — önceki gönderim 75 puan · … · 31 Ekim 2026" (0090).
 *
 * `gonderdi` false + `yeniden_acma` dolu ⇒ öğrenci GÖNDERMEDİ DEĞİL,
 * gönderdi ve öğretmen yeniden açtı. Asıl kusur buradaydı: liste yalnız
 * "göndermedi" diyordu ve veliye öyle aktarılıyordu.
 *
 * AYRI BİR "Yeniden açıldı" ETİKETİ YOK. İlk yazımda vardı; görsel ölçüm
 * gösterdi ki cümle zaten aynı sözle başlıyor ve etiket aynı şeyi ikinci
 * kez söylüyordu. Onun yerine satırın VURGUSU durumu ayırıyor:
 *
 *   bekliyor → koyu metin: öğretmenin hâlâ takip etmesi gereken satır,
 *   gonderdi → soluk metin: öğrenci yeniden gönderdi, bu artık geçmiş.
 *
 * 0090 çalışmamış sunucuda alan gelmiyor ve hiçbir şey çizilmiyor.
 */
function YenidenAcmaSatiri({ satir }: { satir: GonderimSatiri }) {
  // Öğretmen SEBEBİ GÖRÜYOR: kendi yazdığı cümle.
  const metin = yenidenAcmaSatiri(satir.yeniden_acma, { sebepGoster: true });
  if (metin === null) return null;
  const bekliyor = ogretmenDurumu(satir.gonderdi, satir.yeniden_acma) === 'bekliyor';
  return (
    <p
      className={`mt-1 text-[13px] ${bekliyor ? 'font-medium text-ink' : 'text-muted'}`}
      data-test="yeniden-acma-satiri"
    >
      {metin}
    </p>
  );
}

/** Tek bir açık uçlu gönderimin puanlama kartı. */
function Puanlama({
  satir,
  token,
  onKaydedildi,
}: {
  satir: GonderimSatiri;
  token: string;
  onKaydedildi: () => void;
}) {
  const { bildir } = useToast();
  const [puan, setPuan] = useState('');
  const [yorum, setYorum] = useState('');
  const [kaydediyor, setKaydediyor] = useState(false);
  const [alanHatasi, setAlanHatasi] = useState<string | null>(null);

  async function kaydet() {
    const n = Number(puan);
    // Sunucu da sınırı zorluyor; buradaki kontrol öğretmeni bir tur
    // beklemekten kurtarıyor, kuralın kendisi değil.
    if (puan.trim() === '' || Number.isNaN(n) || n < 0 || n > 100) {
      return setAlanHatasi('Puan 0 ile 100 arasında bir sayı olmalı.');
    }
    setAlanHatasi(null);
    setKaydediyor(true);
    try {
      await rpc('acik_puanla', {
        p_token: token,
        p_gonderim: satir.gonderim_id,
        p_puan: n,
        p_yorum: yorum.trim() || null,
      });
      bildirimleriDurt();
      bildir(`${satir.ogrenci} için ${n} puan kaydedildi`, 'basari');
      onKaydedildi();
    } catch (e) {
      bildir(e instanceof Error ? e.message : 'Puan kaydedilemedi.', 'hata');
    } finally {
      setKaydediyor(false);
    }
  }

  return (
    <Card vurgu="uyari" className="mb-2">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-ink">{satir.ogrenci}</p>
          {satir.zaman && (
            <p className="text-[13px] text-muted">{TARIH.format(new Date(satir.zaman))}</p>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-1">
          {satir.gecikmeli && <Tag tur="uyari">Gecikmeli</Tag>}
          <EkSure tarih={satir.ek_sure} />
        </div>
      </div>
      {/* 0090: açık uçluyu puanlarken öğretmen bunun KAÇINCI gönderim
          olduğunu ve önceki puanı görüyor. */}
      <div className="mb-3">
        <YenidenAcmaSatiri satir={satir} />
      </div>

      {satir.gonderim_id && satir.foto_var && (
        <div className="mb-3">
          <CozumDugmesi gonderimId={satir.gonderim_id} />
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="sm:w-[140px]">
          <Field etiket="Puan" zorunlu {...(alanHatasi ? { hata: alanHatasi } : {})}>
            {(k) => (
              <Input
                {...k}
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                value={puan}
                onChange={(e) => setPuan(e.target.value)}
              />
            )}
          </Field>
        </div>
        <div className="flex-1">
          <Field etiket="Not" ipucu="İsteğe bağlı. Öğrenci bu notu görecek.">
            {(k) => (
              <Textarea {...k} rows={2} value={yorum} onChange={(e) => setYorum(e.target.value)} />
            )}
          </Field>
        </div>
      </div>

      <Button onClick={kaydet} yukleniyor={kaydediyor} yuklenmeMetni="Kaydediliyor">
        Puanı kaydet
      </Button>
    </Card>
  );
}
