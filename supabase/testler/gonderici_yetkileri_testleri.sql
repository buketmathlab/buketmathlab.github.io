-- =============================================================================
-- SEKİZ — GÖNDERİCİNİN YETKİLERİ (0097)
--
-- BU DOSYANIN VARLIK SEBEBİ BİR KUSUR.
--
-- 0096'da `oturum_gecerli_mi` eklendi ve şöyle yazıldı:
--
--     revoke all on function ... from public, anon, authenticated;
--     grant execute on function ... to anon, authenticated;
--
-- `revoke all ... from public`, service_role'ün PUBLIC üzerinden gelen
-- örtük EXECUTE hakkını da düşürüyor. Sonra service_role'a geri
-- verilmedi. Edge Function tam olarak o rolle çalıştığı için jetonu
-- doğrulayamadı ve bütün "dürtme" çağrıları 401 aldı.
--
-- Sonuç CANLIDA görüldü: bildirim anında gitmedi, yalnız akşamki
-- süpürmeyle — saatler sonra — düştü. Edge Function kayıtları
-- 401/401/401 gösterdi.
--
-- BU TUZAK DAHA ÖNCE DE YAŞANMIŞTI. `calistir.sh`'ın başında yazılı:
-- "0005'in service_role'ün EXECUTE hakkını PUBLIC üzerinden düşürdüğü
-- CANLIDA anlaşıldı." O ders yazıldı ama TESTE DÖNÜŞMEDİ; bu yüzden
-- tekrarlandı.
--
-- Buradaki test o dersi ölçüye çeviriyor: göndericinin çağırdığı her uç,
-- GERÇEKTEN service_role kimliğine geçilerek çağrılıyor. Yetkiyi
-- `has_function_privilege` ile sormak yetmez — kataloğa bakmak, çalışmayı
-- denemekle aynı şey değil.
--
-- LİSTE `push-gonder/index.ts` İLE AYNI OLMALI. Oraya yeni bir çağrı
-- eklenirse buraya da eklenecek; eklenmezse bu test onu yakalamaz, bu
-- yüzden dosyanın adı da listeyi hatırlatıyor.
-- =============================================================================

do $gy$
declare
  uc      text;
  hata    text[] := '{}';
  v_kod   text;
  sayac   integer := 0;
  -- `push-gonder` gövdesinin çağırdığı uçlar, çağrı sırasıyla.
  CAGRILAR constant text[] := array[
    $$select public.oturum_gecerli_mi('zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz')$$,
    $$select public.son_tarih_hatirlatmalarini_kuyrukla()$$,
    $$select public.bildirim_kuyrugu_al(1)$$,
    $$select public.bildirim_isaretle(array[]::uuid[], true)$$,
    $$select public.push_abonelik_sil('yok://bir-sey')$$,
    $$select public.push_basari_yaz(array[]::text[])$$
  ];
begin
  raise notice '--- 13. Gönderici uçları service_role kimliğiyle çağrılıyor ---';

  foreach uc in array CAGRILAR loop
    sayac := sayac + 1;
    begin
      set local role service_role;
      execute uc;
      reset role;
    exception when others then
      get stacked diagnostics v_kod = returned_sqlstate;
      reset role;
      -- 42501 = yetki yok. ASIL ARADIĞIMIZ BU.
      -- Başka bir hata da kusur sayılıyor: gönderici o çağrıyı yaparken
      -- patlayacaksa kuyruk yine boşalmaz.
      hata := hata || (uc || ' → ' || v_kod);
    end;
  end loop;

  if array_length(hata, 1) > 0 then
    raise exception '13a: gönderici % uçtan %''inde takılıyor: %',
      sayac, array_length(hata, 1), array_to_string(hata, ' | ');
  end if;
  raise notice '13a OK — % ucun hepsi service_role ile çalışıyor', sayac;

  -- ===========================================================================
  raise notice '--- 13b. Aynı uçlar tarayıcıya KAPALI kalmalı ---';
  -- ===========================================================================
  -- Yetki vermek, kapıyı herkese açmak değil. Göndericinin uçları
  -- `anon`dan uzak durmaya devam etmeli — `oturum_gecerli_mi` hariç,
  -- çünkü dürtmeyi tarayıcı yapıyor (0096, gerekçesi orada).
  for uc in
    select x from unnest(array[
      'public.bildirim_kuyrugu_al(integer)',
      'public.bildirim_isaretle(uuid[],boolean)',
      'public.push_abonelik_sil(text)',
      'public.son_tarih_hatirlatmalarini_kuyrukla()',
      'public.push_basari_yaz(text[])'
    ]) x
  loop
    if has_function_privilege('anon', uc, 'execute') then
      hata := hata || (uc || ' anon''a AÇIK');
    end if;
  end loop;

  if array_length(hata, 1) > 0 then
    raise exception '13b: % tarayıcıya açılmış', array_to_string(hata, ' | ');
  end if;
  raise notice '13b OK — gönderici uçları tarayıcıya kapalı';

  -- ===========================================================================
  raise notice '--- 13c. son_basari damgası yazılıyor ---';
  -- ===========================================================================
  -- 0093 sütunu açmıştı ama kimse yazmıyordu; bu yüzden "gerçekten
  -- gönderildi" ile "cihazı yoktu" ayırt edilemiyordu ve teşhis
  -- sırasında zaman kaybettirdi.
  insert into public.push_abonelikleri (rol, kisi_id, endpoint, p256dh, auth)
  values ('ogrenci', gen_random_uuid(), 'yok://damga-testi', 'p', 'a')
  on conflict (endpoint) do update set son_basari = null, hata_sayisi = 3;

  perform public.push_basari_yaz(array['yok://damga-testi']);

  if (select son_basari from public.push_abonelikleri
       where endpoint = 'yok://damga-testi') is null then
    raise exception '13c: başarılı gönderim aboneliğe damgalanmadı';
  end if;
  if (select hata_sayisi from public.push_abonelikleri
       where endpoint = 'yok://damga-testi') <> 0 then
    raise exception '13c2: damga hata sayacını sıfırlamadı';
  end if;
  delete from public.push_abonelikleri where endpoint = 'yok://damga-testi';
  raise notice '13c OK — son_basari yazılıyor, hata sayacı sıfırlanıyor';

  -- ===========================================================================
  raise notice '--- 13d. Kuyruk satırı etiket için tur ve kaynak taşıyor ---';
  -- ===========================================================================
  -- Olmadan servis işçisi bütün mesaj bildirimlerine aynı etiketi
  -- veriyor ve ikincisi birincinin üstüne SESSİZCE yazılıyor.
  insert into public.bildirim_kuyrugu
    (rol, kisi_id, tur, baslik, metin, yol, kaynak_id)
  values ('ogrenci', gen_random_uuid(), 'mesaj', 'Etiket', 'x',
          '/ogrenci/mesajlar', gen_random_uuid());

  if not exists (
    select 1 from jsonb_array_elements(public.bildirim_kuyrugu_al(200)) e
     where e ? 'tur' and e ? 'kaynak'
       and (e->>'tur') is not null and (e->>'kaynak') is not null
  ) then
    raise exception '13d: kuyruk satırı tur/kaynak taşımıyor — etiket benzersiz olamaz';
  end if;
  raise notice '13d OK — tur ve kaynak satırla birlikte geliyor';

  raise notice '';
  raise notice 'GÖNDERİCİ YETKİLERİ TESTLERİ: 4 ÖLÇÜM GEÇTİ';
end $gy$;
