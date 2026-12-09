-- =============================================================================
-- SEKİZ — DUYURU BİLDİRİMİ (0094)
--
-- Öğretmenin isteği: "Ben duyurular kısmına bir genel mesaj yazdığımda da
-- bildirim gitsin."
--
-- BU DOSYANIN ÖLÇEMEDİĞİ ŞEY: bildirimin telefona DÜŞTÜĞÜ. Burada ölçülen,
-- gönderimin dayandığı KARAR: kime, kaç kez, hangi metinle.
--
-- Ölçülen:
--   10a Hedef şubenin aktif öğrencisine satır düşüyor
--   10b Pasif öğrenciye düşmüyor
--   10c Hedef olmayan şubeye düşmüyor
--   10d Aynı duyuru ikinci kez eklenirse ikinci bildirim gitmiyor
--   10e Kaldırılmış duyuru bildirim üretmiyor
--   10f Arşiv şubeye düşmüyor (tetikleyici kendi ayakları üzerinde)
--   10g Metin duyurunun metniyle BİREBİR aynı — mesajdan farkı burada
--   10h Tetikleyici fonksiyon `anon`a kapalı
--   10i Tetikleyici DOĞRU TABLODA — tasarım kararının ölçüsü
-- =============================================================================

do $$
declare
  ek    text := substr(md5(random()::text), 1, 6);
  jt    text;
  s_id  uuid;
  v_a   uuid;                 -- hedef şube
  v_b   uuid;                 -- hedef olmayan şube
  v_ars uuid;                 -- arşiv şube
  o_a   uuid;                 -- hedef şubede aktif öğrenci
  o_p   uuid;                 -- hedef şubede pasif öğrenci
  o_b   uuid;                 -- başka şubede aktif öğrenci
  o_ars uuid;                 -- arşiv şubede öğrenci
  d_1   uuid;                 -- normal duyuru
  d_kal uuid;                 -- kaldırılmış duyuru
  n     integer;
  metin text;
  v_tablo text;
begin
  raise notice '--- Kurulum ---';
  update public.ogretmenler set pin_hash =
    extensions.crypt('Duyuru!2026', extensions.gen_salt('bf', 10)) where yonetici;
  jt := (public.giris('Duyuru!2026'))->>'token';
  select id into s_id from public.ogretmenler where yonetici;

  insert into public.siniflar (seviye, sube) values (11, 'X')
    on conflict (seviye, sube) do update set arsiv = false returning id into v_a;
  insert into public.siniflar (seviye, sube) values (11, 'Y')
    on conflict (seviye, sube) do update set arsiv = false returning id into v_b;
  insert into public.siniflar (seviye, sube) values (11, 'Z')
    on conflict (seviye, sube) do update set arsiv = false returning id into v_ars;
  insert into public.ogretmen_siniflari (ogretmen_id, sinif_id)
    values (s_id, v_a), (s_id, v_b), (s_id, v_ars) on conflict do nothing;

  delete from public.bildirim_kuyrugu;
  delete from public.denetim_izi where tablo = 'duyurular';
  delete from public.duyurular;
  delete from public.giris_kodlari where ogrenci_id in
    (select id from public.ogrenciler where sinif_id in (v_a, v_b, v_ars));
  delete from public.ogrenciler where sinif_id in (v_a, v_b, v_ars);

  o_a   := (public.ogrenci_ekle(jt, 'Ada Duyuru ' || ek,   'okul', v_a))->>'id';
  o_p   := (public.ogrenci_ekle(jt, 'Pasif Duyuru ' || ek, 'okul', v_a))->>'id';
  o_b   := (public.ogrenci_ekle(jt, 'Baran Duyuru ' || ek, 'okul', v_b))->>'id';
  o_ars := (public.ogrenci_ekle(jt, 'Arşiv Duyuru ' || ek, 'okul', v_ars))->>'id';
  update public.ogrenciler set aktif = false where id = o_p;

  -- ===========================================================================
  raise notice '--- 10a/10b/10c. Kapsam: hedef şubenin aktif öğrencisi ---';
  -- ===========================================================================
  d_1 := (public.duyuru_yayinla(jt, E'  Yarın ders 3. saatte başlıyor.  ',
          array[v_a]))->>'id';

  select count(*) into n from public.bildirim_kuyrugu
   where kaynak_id = d_1 and tur = 'duyuru';
  -- Şubede iki öğrenci var ama biri PASİF: bir satır bekleniyor.
  if n <> 1 then
    raise exception '10a: duyuru sonrası % satır, 1 bekleniyordu', n;
  end if;

  if not exists (select 1 from public.bildirim_kuyrugu
                  where kaynak_id = d_1 and kisi_id = o_a) then
    raise exception '10a: hedef şubenin aktif öğrencisine bildirim gitmedi';
  end if;

  select baslik into metin from public.bildirim_kuyrugu where kaynak_id = d_1 limit 1;
  if metin <> 'Yeni duyuru' then
    raise exception '10a: başlık beklenmedik: %', metin;
  end if;

  select yol into metin from public.bildirim_kuyrugu where kaynak_id = d_1 limit 1;
  -- Duyuru panoda `DuyuruKarti` ile görünüyor; derin bağlantı oraya.
  if metin <> '/ogrenci' then
    raise exception '10a: yol beklenmedik: %', metin;
  end if;

  if exists (select 1 from public.bildirim_kuyrugu where kisi_id = o_p) then
    raise exception '10b: PASİF öğrenciye duyuru bildirimi kuyruğa girdi';
  end if;

  if exists (select 1 from public.bildirim_kuyrugu where kisi_id = o_b) then
    raise exception '10c: HEDEF OLMAYAN şubenin öğrencisine bildirim gitti';
  end if;

  -- ===========================================================================
  raise notice '--- 10d. Aynı duyuru iki kez haber edilmiyor ---';
  -- ===========================================================================
  -- Satır silinip yeniden eklenirse tetikleyici yeniden çalışır; kuyruktaki
  -- (kisi_id, tur, kaynak_id) tekilliği ikinci bildirimi düşürmeli.
  -- Öğrenciyi aynı duyuruyla iki kez dürtmek, hiç dürtmemekten kötü.
  delete from public.duyuru_siniflari where duyuru_id = d_1 and sinif_id = v_a;
  insert into public.duyuru_siniflari (duyuru_id, sinif_id) values (d_1, v_a);

  select count(*) into n from public.bildirim_kuyrugu
   where kaynak_id = d_1 and tur = 'duyuru';
  if n <> 1 then
    raise exception '10d: yeniden ekleme % satıra çıkardı, 1 olmalıydı', n;
  end if;

  -- ===========================================================================
  raise notice '--- 10e. Kaldırılmış duyuru bildirim üretmiyor ---';
  -- ===========================================================================
  -- `duyuru_yayinla` kaldırılmış duyuru üretemediği için satır doğrudan
  -- yazılıyor: ölçülen şey zaten TETİKLEYİCİNİN kendi koşulu.
  insert into public.duyurular (ogretmen_id, metin, kaldirildi)
  values (s_id, 'Kaldırılmış duyuru ' || ek, now())
  returning id into d_kal;

  insert into public.duyuru_siniflari (duyuru_id, sinif_id) values (d_kal, v_a);

  if exists (select 1 from public.bildirim_kuyrugu where kaynak_id = d_kal) then
    raise exception '10e: KALDIRILMIŞ duyuru bildirim üretti — '
                    'öğrenci açtığında ortada duyuru bulamaz';
  end if;

  -- ===========================================================================
  raise notice '--- 10f. Arşiv şubeye bildirim gitmiyor ---';
  -- ===========================================================================
  update public.siniflar set arsiv = true where id = v_ars;

  insert into public.duyurular (ogretmen_id, metin)
  values (s_id, 'Arşiv şubeye duyuru ' || ek)
  returning id into d_kal;

  insert into public.duyuru_siniflari (duyuru_id, sinif_id) values (d_kal, v_ars);

  if exists (select 1 from public.bildirim_kuyrugu where kaynak_id = d_kal) then
    raise exception '10f: ARŞİV şubede bildirim üretildi';
  end if;

  -- ===========================================================================
  raise notice '--- 10g. Metin duyurunun metniyle birebir ---';
  -- ===========================================================================
  -- 0093''te ÖZEL MESAJIN metni bildirime konmuyordu. Duyuruda konuyor ve
  -- bu fark bilinçli: duyuru zaten bütün şubeye açık bir ilan. Bu test o
  -- kararın yerinde durduğunu ölçüyor — birinin "tutarlılık olsun" diye
  -- metni kaldırması sessiz bir gerileme olurdu.
  select k.metin into metin
    from public.bildirim_kuyrugu k where k.kaynak_id = d_1 limit 1;

  if metin is distinct from (select d.metin from public.duyurular d where d.id = d_1) then
    raise exception '10g: bildirim metni duyurunun metni değil: %', metin;
  end if;

  if metin <> 'Yarın ders 3. saatte başlıyor.' then
    raise exception '10g: metin beklenmedik (kırpma bozulmuş olabilir): %', metin;
  end if;

  -- ===========================================================================
  raise notice '--- 10h. Tetikleyici fonksiyon anon''a kapalı ---';
  -- ===========================================================================
  if has_function_privilege('anon', 'public.tetik_bildirim_duyuru()', 'execute') then
    raise exception '10h: tetik_bildirim_duyuru anon anahtarıyla çağrılabiliyor';
  end if;

  -- ===========================================================================
  raise notice '--- 10i. Tetikleyici DOĞRU TABLODA ---';
  -- ===========================================================================
  -- 0094''ün bütün tasarım kararı bu: `duyurular` üzerine konan bir
  -- tetikleyici duyuruyu henüz hiçbir şubeye bağlanmamışken görür ve
  -- SESSİZCE hiç bildirim üretmez. Yanlış tabloya taşınırsa yukarıdaki
  -- testler de kırmızıya döner, ama sebebi burada açıkça yazılı dursun.
  select c.relname into v_tablo
    from pg_trigger t join pg_class c on c.oid = t.tgrelid
   where t.tgname = 'duyuru_siniflari_bildirim' and not t.tgisinternal;

  if v_tablo is distinct from 'duyuru_siniflari' then
    raise exception '10i: tetikleyici "%" tablosunda — duyuru_siniflari olmalı', v_tablo;
  end if;

  -- ===========================================================================
  raise notice '--- 10j. Tür listesi hâlâ KAPALI ---';
  -- ===========================================================================
  -- 0094 kısıtı genişletti; kaldırmadı. Kaldırılmış olsaydı yazım hatasıyla
  -- gelen bir tür ('duyru') sessizce kuyruğa girer, hiçbir yere gitmez ve
  -- kimse fark etmezdi.
  begin
    insert into public.bildirim_kuyrugu
      (rol, kisi_id, tur, baslik, metin, yol, kaynak_id)
    values ('ogrenci', o_a, 'duyru', 'Yanlış tür', 'x', '/ogrenci',
            gen_random_uuid());
    raise exception '10j: uydurma tür kuyruğa girdi — kısıt kaldırılmış';
  exception
    when check_violation then null;
  end;

  raise notice '';
  raise notice 'DUYURU BİLDİRİMİ TESTLERİ: 10 ÖLÇÜM GEÇTİ';
end $$;
