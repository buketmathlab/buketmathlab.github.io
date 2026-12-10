-- =============================================================================
-- SEKİZ — VELİYE MESAJ BİLDİRİMİ (0095)
--
-- Öğretmenin isteği: "Veliye bildirim mesaj gönderildiğinde gitsin."
--
-- Ölçülen:
--   11a Öğretmen VELİ kanalına yazınca veli satırı düşüyor
--   11b Satırın rolü 'veli', yolu /veli/mesajlar
--   11c **MESAJ METNİ BİLDİRİME SIZMIYOR** (ödeme kuralı)
--   11d Veli satırı ÖĞRENCİNİN cihazına gitmiyor — kanal ayrımı
--   11e Öğrenci kanalındaki mesaj veliye gitmiyor
--   11f Velinin YAZDIĞI mesaj veliye/öğrenciye gitmiyor (öğretmene gidiyor)
--   11g `push_abone_mi`: cihaz devredilince eski rol "abone değilim" diyor
--   11h `push_abone_mi` rol sınırlı: öğretmen velinin cihazını görmüyor
--
-- BU DOSYANIN ÖLÇEMEDİĞİ: bildirimin telefona düştüğü.
-- =============================================================================

do $$
declare
  ek   text := substr(md5(random()::text), 1, 6);
  jt   text;
  s_id uuid;
  v_s  uuid;
  o_a  uuid;
  joa  text;                  -- öğrenci jetonu
  jva  text;                  -- veli jetonu
  m_o  uuid;                  -- öğrenci kanalı mesajı
  m_v  uuid;                  -- veli kanalı mesajı
  m_gel uuid;                 -- veliden gelen mesaj
  n    integer;
  s    text;
  UC   constant text := 'https://push.ornek/ortak-cihaz';
begin
  raise notice '--- Kurulum ---';
  update public.ogretmenler set pin_hash =
    extensions.crypt('VeliBildirim!2026', extensions.gen_salt('bf', 10)) where yonetici;
  jt := (public.giris('VeliBildirim!2026'))->>'token';
  select id into s_id from public.ogretmenler where yonetici;

  insert into public.siniflar (seviye, sube) values (10, 'V')
    on conflict (seviye, sube) do update set arsiv = false returning id into v_s;
  insert into public.ogretmen_siniflari (ogretmen_id, sinif_id)
    values (s_id, v_s) on conflict do nothing;

  delete from public.bildirim_kuyrugu;
  delete from public.push_abonelikleri;
  delete from public.mesajlar where ogrenci_id in
    (select id from public.ogrenciler where sinif_id = v_s);
  delete from public.giris_kodlari where ogrenci_id in
    (select id from public.ogrenciler where sinif_id = v_s);
  delete from public.ogrenciler where sinif_id = v_s;

  o_a := (public.ogrenci_ekle(jt, 'Vera Bildirim ' || ek, 'okul', v_s))->>'id';
  joa := (public.giris((select kod from public.giris_kodlari
                         where ogrenci_id = o_a and rol = 'ogrenci')))->>'token';
  jva := (public.giris((select kod from public.giris_kodlari
                         where ogrenci_id = o_a and rol = 'veli')))->>'token';

  -- ONAM OLMADAN VELİ BİLDİRİM AÇAMAZ (0095). Önce o kapının kapalı
  -- olduğunu ölçüyoruz; sonra onam verilip testin geri kalanı koşuyor.
  begin
    perform public.push_abone_ol(jva, 'https://push.ornek/onamsiz', 'p', 'a');
    raise exception '11-0: ONAMSIZ veli bildirim açabildi';
  exception when sqlstate '42501' then null;
  end;
  perform public.onam_ver(jva, public._gecerli_onam_surumu(), 'Vera Velisi');

  -- ===========================================================================
  raise notice '--- 11a/11b/11c. Veli kanalı: satır, yol, METİN YOK ---';
  -- ===========================================================================
  perform public.mesaj_gonder(jt, 'Ödeme için haftaya uğrayabilir misiniz?', o_a, 'veli');
  select id into m_v from public.mesajlar
   where ogrenci_id = o_a and kanal = 'veli' and kimden = 'ogretmen'
   order by created_at desc limit 1;

  select count(*) into n from public.bildirim_kuyrugu
   where kaynak_id = m_v and rol = 'veli';
  if n <> 1 then
    raise exception '11a: veli kanalı mesajı % satır üretti, 1 bekleniyordu', n;
  end if;

  select yol into s from public.bildirim_kuyrugu where kaynak_id = m_v;
  if s <> '/veli/mesajlar' then
    raise exception '11b: yol beklenmedik: %', s;
  end if;

  select kisi_id::text into s from public.bildirim_kuyrugu where kaynak_id = m_v;
  if s <> o_a::text then
    raise exception '11b2: kisi_id çocuğun kimliği olmalıydı: %', s;
  end if;

  -- ÖDEME KURALI. Bildirim kilit ekranında görünür; velinin telefonu
  -- evde masada durabilir ve çocuk yanından geçebilir. Metni koymak,
  -- kapalı bir kanalı kilit ekranında açmak olurdu.
  select metin into s from public.bildirim_kuyrugu where kaynak_id = m_v;
  if s like '%Ödeme%' or s like '%uğrayabilir%' then
    raise exception '11c: MESAJIN METNİ bildirime sızdı: %', s;
  end if;
  if s is null or length(btrim(s)) = 0 then
    raise exception '11c2: bildirim metni boş — veli ne olduğunu anlamaz';
  end if;

  -- ===========================================================================
  raise notice '--- 11d. Veli satırı ÖĞRENCİNİN cihazına gitmiyor ---';
  -- ===========================================================================
  -- Bu dosyanın en kritik ölçümü. `_oturum` veli jetonunda ÇOCUĞUN
  -- kimliğini döndürüyor, yani `kisi_id` ikisinde de aynı. Ayıran tek şey
  -- `rol`. O koşul düşerse öğretmen-veli yazışması çocuğun telefonuna
  -- düşer — ödeme konuşmaları dahil.
  perform public.push_abone_ol(joa, 'https://push.ornek/ogrenci-cihaz', 'p1', 'a1');
  perform public.push_abone_ol(jva, 'https://push.ornek/veli-cihaz', 'p2', 'a2');

  select count(*) into n
    from jsonb_array_elements(public.bildirim_kuyrugu_al(200)) e,
         jsonb_array_elements(e->'abonelikler') a
   where (e->>'id')::uuid = (select id from public.bildirim_kuyrugu where kaynak_id = m_v)
     and a->>'endpoint' = 'https://push.ornek/ogrenci-cihaz';
  if n <> 0 then
    raise exception '11d: VELİ bildirimi öğrencinin cihazına gidiyor';
  end if;

  select count(*) into n
    from jsonb_array_elements(public.bildirim_kuyrugu_al(200)) e,
         jsonb_array_elements(e->'abonelikler') a
   where (e->>'id')::uuid = (select id from public.bildirim_kuyrugu where kaynak_id = m_v)
     and a->>'endpoint' = 'https://push.ornek/veli-cihaz';
  if n <> 1 then
    raise exception '11d2: veli bildirimi velinin cihazına da gitmiyor (% adet)', n;
  end if;

  -- ===========================================================================
  raise notice '--- 11e. Öğrenci kanalı veliye gitmiyor ---';
  -- ===========================================================================
  perform public.mesaj_gonder(jt, 'Ödevini bekliyorum.', o_a, 'ogrenci');
  select id into m_o from public.mesajlar
   where ogrenci_id = o_a and kanal = 'ogrenci' and kimden = 'ogretmen'
   order by created_at desc limit 1;

  if exists (select 1 from public.bildirim_kuyrugu
              where kaynak_id = m_o and rol = 'veli') then
    raise exception '11e: öğrenci kanalındaki mesaj veliye bildirim üretti';
  end if;
  if not exists (select 1 from public.bildirim_kuyrugu
                  where kaynak_id = m_o and rol = 'ogrenci') then
    raise exception '11e2: öğrenci kanalı öğrenciye de gitmiyor — 0093 bozuldu';
  end if;

  -- ===========================================================================
  raise notice '--- 11f. GELEN mesaj bildirim üretmiyor ---';
  -- ===========================================================================
  -- Öğretmene bildirim bu turda yok. Velinin yazdığı mesaj hiç kimseye
  -- bildirim üretmemeli — en çok da velinin kendisine.
  --
  -- SATIR DOĞRUDAN YAZILIYOR: `mesaj_gonder` veli rolünde ONAM KAPISINA
  -- takılıyor (0034) ve burada ölçülen şey onam değil, TETİKLEYİCİNİN
  -- kendi koşulu (`kimden <> 'ogretmen'`). Onamı kurmak testi uzatır ve
  -- ölçtüğü şeyi değiştirmez.
  insert into public.mesajlar (ogrenci_id, kimden, metin, kanal, ogretmen_id)
  values (o_a, 'veli', 'Teşekkürler hocam.', 'veli', s_id)
  returning id into m_gel;
  -- 0096'DA DEĞİŞEN: velinin yazdığı mesaj artık ÖĞRETMENE bildirim
  -- üretiyor (öğretmenin isteği). Burada ölçülen şey değişmedi ve
  -- değişmemeli: veli KENDİ yazdığı mesaj için uyandırılmamalı.
  if exists (select 1 from public.bildirim_kuyrugu
              where kaynak_id = m_gel and rol = 'veli') then
    raise exception '11f: veli KENDİ yazdığı mesaj için bildirim aldı';
  end if;
  if exists (select 1 from public.bildirim_kuyrugu
              where kaynak_id = m_gel and rol = 'ogrenci') then
    raise exception '11f2: velinin mesajı ÖĞRENCİYE bildirim üretti';
  end if;
  -- Öğretmene gitmesi 0096'nın konusu; orada ayrıntılı ölçülüyor.
  if not exists (select 1 from public.bildirim_kuyrugu
                  where kaynak_id = m_gel and rol = 'ogretmen') then
    raise exception '11f3: velinin mesajı ÖĞRETMENE bildirim üretmedi (0096)';
  end if;

  -- ===========================================================================
  raise notice '--- 11g. Devredilen cihazda kart yalan söylemiyor ---';
  -- ===========================================================================
  -- Bir tarayıcı bir origin için TEK abonelik tutabilir. Aynı telefonda
  -- önce öğrenci, sonra veli giriş yaparsa kayıt veliye geçiyor. Öğrenci
  -- tarafı bunu bilmeli, yoksa kart "açık" der ve hiçbir şey gelmez.
  perform public.push_abone_ol(joa, UC, 'p', 'a');
  if not ((public.push_abone_mi(joa, UC))->>'abone')::boolean then
    raise exception '11g: öğrenci kendi aboneliğini göremiyor';
  end if;

  perform public.push_abone_ol(jva, UC, 'p', 'a');
  if ((public.push_abone_mi(joa, UC))->>'abone')::boolean then
    raise exception '11g2: cihaz veliye geçti ama öğrenci kartı hâlâ "açık" diyor';
  end if;
  if not ((public.push_abone_mi(jva, UC))->>'abone')::boolean then
    raise exception '11g3: cihazı devralan veli "abone değilim" diyor';
  end if;

  -- ===========================================================================
  raise notice '--- 11h. push_abone_mi rol kapısı ---';
  -- ===========================================================================
  -- 0096'DA DEĞİŞEN: öğretmen de abone olabildiği için bu uca da erişiyor.
  -- Kapı kalkmadı, daraldı — MÜDÜR hâlâ dışarıda (yazışması yok,
  -- bildirilecek olayı yok).
  if ((public.push_abone_mi(jt, UC))->>'abone')::boolean then
    raise exception '11h: öğretmen, velinin cihazını kendi aboneliği sandı';
  end if;

  raise notice '';
  raise notice 'VELİ BİLDİRİMİ TESTLERİ: 8 ÖLÇÜM GEÇTİ';
end $$;
