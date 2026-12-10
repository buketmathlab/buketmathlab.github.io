-- SEKİZ — 0097: Bildirim anında gelmiyordu (düzeltme)
-- Supabase panelinde SQL Editor'a yapıştırıp Run deyin.
-- Açıklamalı tam sürüm: supabase/migrations/0097_bildirim_duzeltme.sql
--
-- ÖNCE YEDEK ALIN. (Öğretmen ekranı → Ayarlar → Verinizin yedeği)
-- 0093–0096 ÇALIŞMIŞ OLMALI.
--
-- NE DÜZELTİYOR
--
-- Bildirim ancak akşamki süpürmeyle — saatler sonra — geliyordu.
-- Sebebi 0096'da unutulan tek bir yetki: `oturum_gecerli_mi`
-- fonksiyonu `service_role`a kapalıydı. Edge Function o rolle
-- çalıştığı için jetonu doğrulayamıyor ve her "dürtme" çağrısını
-- 401 ile reddediyordu. Kayıtlarda 401/401/401 görüldü.
--
--   • Eksik yetki veriliyor; göndericinin çağırdığı ALTI ucun hepsi
--     tek tek sayılıp veriliyor ki bir daha atlanmasın.
--   • Kuyruk satırı artık `tur` ve `kaynak` da taşıyor: servis işçisi
--     her bildirime BENZERSİZ etiket verebilsin diye. Etiket aynıyken
--     ikinci bildirim birincinin üstüne SESSİZCE yazılıyordu.
--   • Yeni `push_basari_yaz`: gerçekten ulaşılan cihaza damga vuruyor,
--     böylece "gönderildi" ile "cihazı yoktu" karışmıyor.
--
-- BU DOSYADAN SONRA `push-gonder` FONKSİYONU DA YENİDEN YÜKLENMELİ.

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
