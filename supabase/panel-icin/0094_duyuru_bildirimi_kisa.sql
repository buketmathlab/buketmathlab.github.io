-- SEKİZ — 0094: Duyuru da bildirim üretiyor
-- Supabase panelinde SQL Editor'a yapıştırıp Run deyin.
-- Açıklamalı tam sürüm: supabase/migrations/0094_duyuru_bildirimi.sql
--
-- ÖNCE YEDEK ALIN. (Öğretmen ekranı → Ayarlar → Verinizin yedeği)
-- 0093 ÇALIŞMIŞ OLMALI.
--
-- NE YAPIYOR
--
-- Öğretmenin isteği: "Ben duyurular kısmına bir genel mesaj yazdığımda da
-- bildirim gitsin."
--
--   • Duyuru bir şubeye yapıldığı anda, o şubenin AKTİF öğrencilerine
--     bildirim kuyruğa giriyor.
--   • Bildirimde DUYURUNUN METNİ görünüyor. (Öğretmenin kararı: duyuru
--     zaten bütün şubeye açık bir ilan; özel mesajda metin konmuyor.)
--   • Kaldırılmış duyuru ve arşiv şube dışarıda.
--   • Aynı duyuru aynı öğrenciye iki kez gitmiyor.
--
-- NE YAPMIYOR: bildirimi GÖNDERMİYOR. Gönderme işi `push-gonder` Edge
-- Function'ında. Bu dosya tek başına çalıştırıldığında hiçbir şey bozulmaz.
--
-- DEĞİŞEN TEK ESKİ ŞEY: `bildirim_kuyrugu.tur` kısıtı. 0093'te dört tür
-- sayıyordu, şimdi beş. Kısıt kaldırılmıyor, genişletiliyor.

-- -----------------------------------------------------------------------------
-- KUYRUK YENİ TÜRÜ TANISIN
--
-- 0093'teki kısıt dört tür sayıyordu: yeni_odev · son_tarih · puan · mesaj.
-- Beşincisi eklenmeden tetikleyici ilk duyuruda patlar — nitekim testler
-- tam olarak bunu yakaladı.
--
-- Kısıt KALDIRILMIYOR, GENİŞLETİLİYOR. Liste yine kapalı kalıyor: açık
-- uçlu bırakmak, yazım hatasıyla gelen bir türün ('duyru') sessizce
-- kuyruğa girip hiçbir yere gitmemesine yol açardı.
-- -----------------------------------------------------------------------------
alter table public.bildirim_kuyrugu
  drop constraint if exists bildirim_kuyrugu_tur_check;
alter table public.bildirim_kuyrugu
  add constraint bildirim_kuyrugu_tur_check
  check (tur in ('yeni_odev', 'son_tarih', 'puan', 'mesaj', 'duyuru'));

-- -----------------------------------------------------------------------------
-- TETİKLEYİCİ 4 — ŞUBEYE DUYURU
-- -----------------------------------------------------------------------------
create or replace function public.tetik_bildirim_duyuru()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_metin      text;
  v_kaldirildi timestamptz;
begin
  select u.metin, u.kaldirildi
    into v_metin, v_kaldirildi
    from public.duyurular u
   where u.id = new.duyuru_id;

  -- Duyuru yoksa iş yok. (`found`, kayıt değişkeninin boş olup
  -- olmadığını tahmin etmekten güvenli.)
  if not found then return new; end if;

  -- Kaldırılmış duyuru için bildirim gitmez: öğrenci açtığında ortada
  -- duyuru bulamaz.
  if v_kaldirildi is not null then return new; end if;

  -- ARŞİV ŞUBEYE BİLDİRİM GİTMEZ. `duyuru_yayinla` arşiv şubeyi zaten
  -- reddediyor (0065); buradaki denetim onun tekrarı değil,
  -- tetikleyicinin KENDİ AYAKLARI ÜZERİNDE durması. Bu tabloya yarın
  -- başka bir yoldan yazılırsa kural yine işlesin.
  if public._sinif_arsivde(new.sinif_id) then return new; end if;

  insert into public.bildirim_kuyrugu (rol, kisi_id, tur, baslik, metin, yol, kaynak_id)
  select 'ogrenci', o.id, 'duyuru',
         'Yeni duyuru',
         v_metin,
         '/ogrenci',
         new.duyuru_id
    from public.ogrenciler o
   where o.sinif_id = new.sinif_id
     and o.aktif
  on conflict (kisi_id, tur, kaynak_id) do nothing;

  return new;
end;
$$;

drop trigger if exists duyuru_siniflari_bildirim on public.duyuru_siniflari;
create trigger duyuru_siniflari_bildirim
  after insert on public.duyuru_siniflari
  for each row execute function public.tetik_bildirim_duyuru();

/*
 * TETİKLEYİCİ FONKSİYONU TARAYICIYA KAPALI.
 *
 * 0005'in toplu revoke'u yalnız KENDİNDEN ÖNCEKİ fonksiyonlar için
 * geçerli; sonradan yaratılan her fonksiyon `public` rolüne açık doğuyor.
 * 0093'te güvenlik denetimi tam olarak bunu yakalamıştı — üç tetikleyici
 * gövdesi `anon` anahtarıyla çağrılabiliyordu. Aynı hatayı burada
 * tekrarlamamak için satır fonksiyonla birlikte yazılıyor.
 */
revoke all on function public.tetik_bildirim_duyuru() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- KENDİNİ DENETLE
-- -----------------------------------------------------------------------------
do $$
declare
  eksik text[] := '{}';
begin
  if to_regprocedure('public.tetik_bildirim_duyuru()') is null then
    eksik := eksik || 'tetik_bildirim_duyuru yok'::text;
  end if;

  if not exists (select 1 from pg_trigger
                  where tgname = 'duyuru_siniflari_bildirim'
                    and not tgisinternal) then
    eksik := eksik || 'duyuru_siniflari_bildirim tetikleyicisi yok'::text;
  end if;

  -- TETİKLEYİCİ `duyuru_siniflari` ÜZERİNDE OLMALI. Yanlış tabloya
  -- bağlanmış bir tetikleyici "var" görünür ama hiç bildirim üretmez;
  -- dosyanın başındaki 1. maddenin ölçüsü bu.
  if not exists (select 1 from pg_trigger t
                   join pg_class c on c.oid = t.tgrelid
                  where t.tgname = 'duyuru_siniflari_bildirim'
                    and not t.tgisinternal
                    and c.relname = 'duyuru_siniflari') then
    eksik := eksik || 'tetikleyici yanlış tabloda'::text;
  end if;

  -- 0093 çalışmadan bu dosyanın anlamı yok: kuyruk tablosu olmadan
  -- tetikleyici ilk duyuruda patlar.
  if to_regclass('public.bildirim_kuyrugu') is null then
    eksik := eksik || '0093 çalışmamış: bildirim_kuyrugu yok'::text;
  end if;

  -- TÜR KISITI GENİŞLEMEDİYSE tetikleyici ilk duyuruda patlar ve duyuru
  -- hiç yayınlanamaz. Kısıt ihlali tetikleyicinin içinden gelir, yani
  -- öğretmen "duyuru kaydedilemedi" der ve sebebini göremez.
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.bildirim_kuyrugu'::regclass
       and conname  = 'bildirim_kuyrugu_tur_check'
       and pg_get_constraintdef(oid) like '%duyuru%'
  ) then
    eksik := eksik || 'tur kısıtı ''duyuru''yu tanımıyor'::text;
  end if;

  if has_function_privilege('anon', 'public.tetik_bildirim_duyuru()', 'execute') then
    eksik := eksik || 'tetik_bildirim_duyuru anon''a açık!'::text;
  end if;

  if array_length(eksik, 1) > 0 then
    raise exception '0094 eksik: %', array_to_string(eksik, ' | ');
  end if;
end $$;

select public._migration_kaydet('0094');
