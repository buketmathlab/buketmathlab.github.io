-- =============================================================================
-- 0097 — BİLDİRİM DÜZELTMELERİ: DÜRTME 401 VERİYORDU
--
-- Öğretmenin bildirdiği hâl: "Bildirim açık olduğu halde telefona sesli
-- bildirim gelmedi." Bildirim ancak zamanlanmış süpürme koştuğunda —
-- saatler sonra — düşüyordu.
--
-- -----------------------------------------------------------------------------
-- 1. KÖK SEBEP: `service_role`a EXECUTE VERİLMEMİŞ
--
-- Edge Function kayıtları kesin söyledi: dürtme çağrıları 401 alıyordu.
-- Sebebi 0096'da yazdığım üç satır:
--
--     revoke all on function public.oturum_gecerli_mi(text)
--       from public, anon, authenticated;
--     grant execute on function public.oturum_gecerli_mi(text)
--       to anon, authenticated;
--
-- `revoke all ... from public`, service_role'ün PUBLIC üzerinden gelen
-- örtük EXECUTE hakkını da düşürüyor. Sonra yalnız anon ve authenticated
-- geri verildi; service_role unutuldu. Edge Function tam olarak o rolle
-- çalışıyor, yani jetonu doğrulamak isteyince "yetki yok" alıyor ve
-- çağrıyı 401 ile reddediyor.
--
-- 0093'te aynı ihtiyaç görülmüş ve `bildirim_kuyrugu_al`,
-- `bildirim_isaretle`, `push_abonelik_sil`,
-- `son_tarih_hatirlatmalarini_kuyrukla` için açıkça verilmişti. 0096'da
-- eklenen tek yeni uçta atlandı.
--
-- BU TUZAK BU DEPODA BİR KEZ YAŞANMIŞTI. `calistir.sh`'ın başında
-- yazılı: "0005'in service_role'ün EXECUTE hakkını PUBLIC üzerinden
-- düşürdüğü CANLIDA anlaşıldı." Yazılı ders, TESTİ OLMADIĞI İÇİN
-- tekrarlandı. Bu turun asıl işi o test:
-- `gonderici_yetkileri_testleri.sql` artık göndericinin çağırdığı her
-- ucu service_role kimliğiyle tek tek deniyor.
--
-- -----------------------------------------------------------------------------
-- 2. AYNI ETİKET: İKİNCİ BİLDİRİM SESSİZCE ÜSTÜNE YAZILIYORDU
--
-- Servis işçisi bildirimi `tag: yol` ile gösteriyordu. `yol` paylaşılan
-- bir değer: bütün mesaj bildirimleri `/ogrenci/mesajlar`, bütün
-- duyurular `/ogrenci`. Aynı etiketli ikinci bildirim birincinin YERİNE
-- geçiyor ve `renotify: false` olduğu için ses de çıkarmıyor.
--
-- Ölçülen hâl: 16:23'teki süpürme ÜÇ bildirim gönderdi, öğretmen BİR
-- tane gördü.
--
-- Etiketin benzersiz olabilmesi için kuyruk satırının `tur` ve
-- `kaynak_id` alanları da gönderiliyor; `bildirim_kuyrugu_al` artık
-- ikisini de döndürüyor.
--
-- -----------------------------------------------------------------------------
-- 3. "GÖNDERİLDİ" SAYISI İKİ ANLAMA GELİYORDU
--
-- Gönderici, aboneliği olmayan satırı da "başarılı" sayıyor (0093'teki
-- bilinçli kural: cihazı olmayan satır sonsuza kadar denenmemeli). Ama
-- çıktıda ikisi aynı sayıya giriyordu, yani `gonderilen: 3` hem
-- "gerçekten gitti" hem "kimsenin cihazı yoktu" demek olabiliyordu.
-- Teşhis sırasında bu ayrımın olmaması zaman kaybettirdi.
--
-- `push_basari_yaz` ile başarılı gönderim ABONELİK SATIRINA damgalanıyor:
-- `son_basari` dolu bir abonelik, o cihaza gerçekten ulaşıldığının
-- kanıtı. 0093 sütunu açmış ama hiç yazmıyordu.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. EKSİK YETKİ
-- -----------------------------------------------------------------------------
grant execute on function public.oturum_gecerli_mi(text) to service_role;

-- -----------------------------------------------------------------------------
-- 2. KUYRUK SATIRI `tur` VE `kaynak_id` DE TAŞIYOR
--
-- Gövdenin geri kalanı 0093'teki ile aynı; yalnız iki alan eklendi.
-- -----------------------------------------------------------------------------
create or replace function public.bildirim_kuyrugu_al(p_adet integer default 50)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_sonuc jsonb;
begin
  update public.bildirim_kuyrugu
     set vazgecildi = now()
   where gonderildi is null
     and vazgecildi is null
     and olusturma < now() - interval '24 hours';

  select coalesce(jsonb_agg(satir), '[]'::jsonb) into v_sonuc from (
    select jsonb_build_object(
             'id', k.id,
             'baslik', k.baslik,
             'metin', k.metin,
             'yol', k.yol,
             -- 0097: servis işçisi BENZERSİZ ETİKET kurabilsin diye.
             -- Olmadığında bütün mesaj bildirimleri aynı etiketi taşıyor
             -- ve ikincisi birincinin üstüne SESSİZCE yazılıyordu.
             'tur', k.tur,
             'kaynak', k.kaynak_id,
             'abonelikler', (
               select coalesce(jsonb_agg(jsonb_build_object(
                        'endpoint', a.endpoint,
                        'p256dh', a.p256dh,
                        'auth', a.auth)), '[]'::jsonb)
                 from public.push_abonelikleri a
                where a.rol = k.rol and a.kisi_id = k.kisi_id)
           ) as satir
      from public.bildirim_kuyrugu k
     where k.gonderildi is null
       and k.vazgecildi is null
       and k.deneme < 5
     order by k.olusturma
     limit greatest(1, least(coalesce(p_adet, 50), 200))
  ) s;

  return v_sonuc;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. BAŞARILI GÖNDERİM ABONELİĞE DAMGALANIYOR
--
-- `son_basari` dolu bir abonelik, o cihaza GERÇEKTEN ulaşıldığının
-- kanıtı. Olmadan "gönderildi" sayısı, cihazı olmayan satırları da
-- içerdiği için hiçbir şey kanıtlamıyordu.
-- -----------------------------------------------------------------------------
create or replace function public.push_basari_yaz(p_endpointler text[])
returns jsonb
language sql
security definer
set search_path = public, extensions, pg_temp
as $$
  with g as (
    update public.push_abonelikleri
       set son_basari = now(), hata_sayisi = 0
     where endpoint = any(coalesce(p_endpointler, '{}'::text[]))
    returning 1
  )
  select jsonb_build_object('yazildi', (select count(*) from g));
$$;

-- -----------------------------------------------------------------------------
-- YETKİLER — SERVICE_ROLE UNUTULMUYOR
--
-- Bu bölümün varlık sebebi 1. maddedeki kusur. Gönderici fonksiyonun
-- çağırdığı HER uç burada tek tek sayılıyor ki bir sonraki eklemede
-- gözden kaçmasın; `gonderici_yetkileri_testleri.sql` aynı listeyi
-- service_role kimliğiyle deniyor.
-- -----------------------------------------------------------------------------
revoke all on function public.push_basari_yaz(text[]) from public, anon, authenticated;
grant execute on function public.push_basari_yaz(text[]) to service_role;

grant execute on function public.bildirim_kuyrugu_al(integer) to service_role;
grant execute on function public.bildirim_isaretle(uuid[], boolean) to service_role;
grant execute on function public.push_abonelik_sil(text) to service_role;
grant execute on function public.son_tarih_hatirlatmalarini_kuyrukla() to service_role;
grant execute on function public.oturum_gecerli_mi(text) to service_role;

-- -----------------------------------------------------------------------------
-- KENDİNİ DENETLE
-- -----------------------------------------------------------------------------
do $$
declare
  eksik text[] := '{}';
  uc    text;
  UCLAR constant text[] := array[
    'public.oturum_gecerli_mi(text)',
    'public.bildirim_kuyrugu_al(integer)',
    'public.bildirim_isaretle(uuid[],boolean)',
    'public.push_abonelik_sil(text)',
    'public.son_tarih_hatirlatmalarini_kuyrukla()',
    'public.push_basari_yaz(text[])'
  ];
begin
  -- ASIL DENETİM: göndericinin çağırdığı her uç service_role'a açık mı.
  -- Bu döngü olmasaydı 0096'daki kusur yine sessizce geçerdi.
  foreach uc in array UCLAR loop
    if to_regprocedure(uc) is null then
      eksik := eksik || (uc || ' yok');
    elsif not has_function_privilege('service_role', uc, 'execute') then
      eksik := eksik || (uc || ' service_role''a KAPALI — dürtme 401 verir');
    end if;
  end loop;

  -- Kuyruk satırı etiket için gereken iki alanı taşıyor mu.
  if (select not (public.bildirim_kuyrugu_al(1) = '[]'::jsonb)
        and not ((public.bildirim_kuyrugu_al(1) -> 0) ? 'tur')) then
    eksik := eksik || 'kuyruk satırında tur yok — etiket benzersiz olamaz'::text;
  end if;

  if array_length(eksik, 1) > 0 then
    raise exception '0097 eksik: %', array_to_string(eksik, ' | ');
  end if;
end $$;

select public._migration_kaydet('0097');
