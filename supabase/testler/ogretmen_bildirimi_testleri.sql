-- =============================================================================
-- SEKİZ — ÖĞRETMENE GELEN MESAJ BİLDİRİMİ (0096)
--
-- Öğretmenin sorusu: "Bir veli ya da öğrenci mesaj gönderdiğinde bana da
-- bildirim gelecek mi?" Gelmiyordu; artık geliyor.
--
-- Ölçülen:
--   12a Öğrencinin yazdığı mesaj öğretmene satır düşürüyor
--   12b Velinin yazdığı mesaj da düşürüyor
--   12c **AD BİLDİRİMDE YOK** — öğretmenin kararı
--   12d Satır DOĞRU ÖĞRETMENE gidiyor (mesajın ogretmen_id'si)
--   12e Sahipsiz mesaj ŞEMADA engelli; tetikleyicide de savunma var
--   12f Öğretmen bildirimi öğrencinin/velinin cihazına gitmiyor
--   12g Öğretmen abone olabiliyor; VEKÂLETTE olamıyor
--   12h Müdür abone olamıyor
--   12i `oturum_gecerli_mi` her rolde true, çöp jetonda false
-- =============================================================================

do $$
declare
  ek    text := substr(md5(random()::text), 1, 6);
  jt    text;                 -- sahip öğretmen
  jt2   text;                 -- ikinci öğretmen
  jvek  text;                 -- sahibin vekâlet jetonu
  jmud  text;                 -- müdür
  s_id  uuid;
  s2_id uuid;
  mud   uuid;
  v_s   uuid;
  o_a   uuid;
  joa   text;
  jva   text;
  m_o   uuid;
  m_v   uuid;
  m_bos uuid;
  n     integer;
  s     text;
begin
  raise notice '--- Kurulum ---';
  update public.ogretmenler set pin_hash =
    extensions.crypt('OgrBildirim!2026', extensions.gen_salt('bf', 10)) where yonetici;
  jt := (public.giris('OgrBildirim!2026'))->>'token';
  select id into s_id from public.ogretmenler where yonetici;

  insert into public.siniflar (seviye, sube) values (10, 'O')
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

  o_a := (public.ogrenci_ekle(jt, 'Oya Bildirim ' || ek, 'okul', v_s))->>'id';
  joa := (public.giris((select kod from public.giris_kodlari
                         where ogrenci_id = o_a and rol = 'ogrenci')))->>'token';
  jva := (public.giris((select kod from public.giris_kodlari
                         where ogrenci_id = o_a and rol = 'veli')))->>'token';
  perform public.onam_ver(jva, public._gecerli_onam_surumu(), 'Oya Velisi');

  -- ===========================================================================
  raise notice '--- 12a/12b/12c/12d. Gelen mesaj öğretmene, AD YOK ---';
  -- ===========================================================================
  perform public.mesaj_gonder(joa, 'Hocam soruyu anlamadım ' || ek, null, 'ogrenci');
  select id into m_o from public.mesajlar
   where ogrenci_id = o_a and kimden = 'ogrenci' order by created_at desc limit 1;

  select count(*) into n from public.bildirim_kuyrugu
   where kaynak_id = m_o and rol = 'ogretmen';
  if n <> 1 then
    raise exception '12a: öğrenci mesajı % satır üretti, 1 bekleniyordu', n;
  end if;

  perform public.mesaj_gonder(jva, 'İyi günler hocam ' || ek, null, 'veli');
  select id into m_v from public.mesajlar
   where ogrenci_id = o_a and kimden = 'veli' order by created_at desc limit 1;

  if not exists (select 1 from public.bildirim_kuyrugu
                  where kaynak_id = m_v and rol = 'ogretmen') then
    raise exception '12b: veli mesajı öğretmene bildirim üretmedi';
  end if;

  -- AD KİLİT EKRANINDA GÖRÜNMEMELİ. Öğretmenin kararı: telefon
  -- öğretmenler odasında masada olabilir ve yazışmanın KİME ait olduğu
  -- da kişisel veri.
  select baslik || ' ' || metin into s from public.bildirim_kuyrugu
   where kaynak_id = m_o and rol = 'ogretmen';
  if s like '%Oya%' then
    raise exception '12c: ÖĞRENCİNİN ADI bildirime sızdı: %', s;
  end if;
  if s not like '%Yeni mesaj var%' then
    raise exception '12c2: başlık beklenmedik: %', s;
  end if;
  -- Mesajın kendisi de girmemeli (0093/0095 kuralıyla tutarlı).
  if s like '%anlamadım%' then
    raise exception '12c3: MESAJIN METNİ bildirime sızdı: %', s;
  end if;

  select kisi_id::text into s from public.bildirim_kuyrugu
   where kaynak_id = m_o and rol = 'ogretmen';
  if s <> s_id::text then
    raise exception '12d: bildirim yanlış öğretmene: %', s;
  end if;

  -- ===========================================================================
  raise notice '--- 12e. ogretmen_id boşsa bildirim yok ---';
  -- ===========================================================================
  -- Kime gideceği belli olmayan bir bildirimi herkese göndermek,
  -- yazışmayı ilgisiz öğretmenlere duyurmak olurdu. Tetikleyicide buna
  -- karşı bir koruma var ama ASIL KORUMA ŞEMADA: `mesajlar.ogretmen_id`
  -- 0033'ten beri NOT NULL, yani sahipsiz mesaj hiç oluşamıyor.
  --
  -- Ölçülen şey bu: kısıt düşerse tetikleyicinin savunması tek başına
  -- kalır ve o zaman bu testin de haber vermesi gerekir.
  m_bos := null;
  begin
    insert into public.mesajlar (ogrenci_id, kimden, metin, kanal, ogretmen_id)
    values (o_a, 'veli', 'Sahipsiz mesaj ' || ek, 'veli', null)
    returning id into m_bos;
    raise exception '12e: ogretmen_id BOŞ mesaj yazılabildi — şema kısıtı düşmüş';
  exception when not_null_violation then null;
  end;

  if m_bos is not null and exists (
       select 1 from public.bildirim_kuyrugu where kaynak_id = m_bos) then
    raise exception '12e2: sahipsiz mesaj bildirim üretti';
  end if;

  -- ===========================================================================
  raise notice '--- 12f. Öğretmen satırı öğrenciye/veliye gitmiyor ---';
  -- ===========================================================================
  perform public.push_abone_ol(joa, 'https://push.ornek/ogr', 'p', 'a');
  perform public.push_abone_ol(jva, 'https://push.ornek/vel', 'p', 'a');
  perform public.push_abone_ol(jt,  'https://push.ornek/ogt', 'p', 'a');

  select count(*) into n
    from jsonb_array_elements(public.bildirim_kuyrugu_al(200)) e,
         jsonb_array_elements(e->'abonelikler') a
   where (e->>'id')::uuid = (select id from public.bildirim_kuyrugu
                              where kaynak_id = m_o and rol = 'ogretmen')
     and a->>'endpoint' in ('https://push.ornek/ogr', 'https://push.ornek/vel');
  if n <> 0 then
    raise exception '12f: öğretmen bildirimi öğrenci/veli cihazına gidiyor';
  end if;

  select count(*) into n
    from jsonb_array_elements(public.bildirim_kuyrugu_al(200)) e,
         jsonb_array_elements(e->'abonelikler') a
   where (e->>'id')::uuid = (select id from public.bildirim_kuyrugu
                              where kaynak_id = m_o and rol = 'ogretmen')
     and a->>'endpoint' = 'https://push.ornek/ogt';
  if n <> 1 then
    raise exception '12f2: öğretmenin kendi cihazına da gitmiyor (%)', n;
  end if;

  -- ===========================================================================
  raise notice '--- 12g. Vekâlette abonelik yasak ---';
  -- ===========================================================================
  -- Sahip başka bir öğretmenin hesabına geçince `_oturum` HEDEFİN
  -- kimliğini döndürüyor. Abonelik açılabilseydi sahibin telefonu o
  -- öğretmenin kimliğiyle kaydedilir ve onun yazışma bildirimleri
  -- sahibin telefonuna düşerdi.
  s2_id := (public.ogretmen_ekle(jt, 'Vekil Hoca ' || ek, 'VekilPin!' || ek))->>'id';
  jvek := (public.ogretmen_olarak_gir(jt, s2_id))->>'token';

  begin
    perform public.push_abone_ol(jvek, 'https://push.ornek/vekalet', 'p', 'a');
    raise exception '12g: VEKÂLETTE abonelik açılabildi';
  exception when sqlstate '42501' then null;
  end;
  if exists (select 1 from public.push_abonelikleri where kisi_id = s2_id) then
    raise exception '12g2: vekâlet denemesi kayıt bıraktı';
  end if;

  -- ===========================================================================
  raise notice '--- 12h. Müdür abone olamıyor ---';
  -- ===========================================================================
  mud := (public.mudur_ekle(jt, 'Müdür Bildirim ' || ek, 'MudurPin!' || ek))->>'id';
  jmud := (public.giris('MudurPin!' || ek))->>'token';
  begin
    perform public.push_abone_ol(jmud, 'https://push.ornek/mudur', 'p', 'a');
    raise exception '12h: MÜDÜR abonelik açabildi';
  exception when sqlstate '42501' then null;
  end;

  -- ===========================================================================
  raise notice '--- 12i. oturum_gecerli_mi ---';
  -- ===========================================================================
  -- Dürtme yolunun kapısı. Gelen mesaj ÖĞRENCİNİN tarayıcısından
  -- doğduğu için öğrenci de dürtebilmeli; yoksa öğretmenin bildirimi
  -- akşamki süpürmeye kadar beklerdi.
  if not ((public.oturum_gecerli_mi(joa))->>'gecerli')::boolean then
    raise exception '12i: öğrenci jetonu geçersiz sayıldı';
  end if;
  if not ((public.oturum_gecerli_mi(jva))->>'gecerli')::boolean then
    raise exception '12i2: veli jetonu geçersiz sayıldı';
  end if;
  if not ((public.oturum_gecerli_mi(jt))->>'gecerli')::boolean then
    raise exception '12i3: öğretmen jetonu geçersiz sayıldı';
  end if;
  -- Çöp jeton PATLAMAMALI, false DÖNMELİ: dürtme yolunda hata gövdesi
  -- okunmuyor ve 500 dönen bir uç kuyruğu da durdururdu.
  if ((public.oturum_gecerli_mi(repeat('x', 64)))->>'gecerli')::boolean then
    raise exception '12i4: çöp jeton geçerli sayıldı';
  end if;

  raise notice '';
  raise notice 'ÖĞRETMEN BİLDİRİMİ TESTLERİ: 9 ÖLÇÜM GEÇTİ';
end $$;
