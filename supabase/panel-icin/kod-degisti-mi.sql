-- SEKİZ — "Öğrencilerin kodu gerçekten değişiyor mu?" ÖLÇÜMÜ
-- Supabase panelinde SQL Editor'a yapıştırıp Run deyin.
--
-- HİÇBİR ŞEY DEĞİŞTİRMEZ. Yalnız okur. Tek bir `select`.
--
-- -----------------------------------------------------------------------------
-- NEDEN BU ÖLÇÜM
--
-- Öğretmen: "Öğrenciler sürekli şifrelerinin değiştiğini söylüyor."
--
-- SEKİZ'de şifre yok, GİRİŞ KODU var. "Şifrem değişti" cümlesi iki ayrı
-- durumda da kurulur ve öğrenci açısından ikisi birbirinin AYNI görünür:
--
--   A) Kod gerçekten değişti → yeni kod gerekiyor
--   B) Kod aynı ama OTURUM düştü → öğrencide kod yok, yeniden girmesi
--      gerekiyor ve kodu bilmiyor
--
-- İkisi farklı sebep, farklı çözüm. Ölçmeden düzeltmeye başlamak yanlış
-- yeri tamir etmek olur.
--
-- -----------------------------------------------------------------------------
-- NASIL OKUNUR
--
-- Kodu değiştiren her iş `created_at` damgasını da yeniliyor (0045 ve
-- 0046 ikisi de `set kod = ..., created_at = now()` yazıyor). Yani
-- "son 7 günde üretilen kod" sayısı, kodun gerçekten değişip
-- değişmediğinin doğrudan cevabı.
--
--   • "Son 7 gün" ve "Son 30 gün" DÜŞÜKSE (örn. 0–2) ama oturumlar
--     düşmüşse → kodlar değişmiyor, sorun oturumda. Safari 7 gün
--     açılmayan sitenin bütün yerel kaydını siliyor; ana ekrana
--     eklenmiş uygulama bu kuraldan muaf.
--
--   • "kendi_kodu_yenilendi" sayısı YÜKSEKSE → öğrenciler panodaki
--     "Kodumu yenile" kartına basıyor. Basan kişi hem kodunu hem öteki
--     cihazlarındaki oturumlarını kaybediyor.
--
--   • "KODU HİÇ OLMAYAN aktif öğrenci" SIFIR DEĞİLSE → o öğrenciler
--     kalıcı kilitli; sınıf listesi eşitlemesi (0064) listede
--     bulamadıklarını pasife düşürüp kodlarını siliyor. En altta
--     adları yazıyor.
-- =============================================================================

with aktif as (
  select o.id, o.ad, o.sinif_id
    from public.ogrenciler o
   where o.aktif
),
kod as (
  select k.*
    from public.giris_kodlari k
    join aktif a on a.id = k.ogrenci_id
   where k.rol = 'ogrenci'
)
select sira, olcum, sonuc
  from (
    select 10 as sira, 'Aktif öğrenci' as olcum,
           (select count(*) from aktif)::text as sonuc
    union all select 11, 'Öğrenci kodu olan',
           (select count(*) from kod)::text
    union all select 12, 'KODU HİÇ OLMAYAN aktif öğrenci (kalıcı kilitli)',
           (select count(*) from aktif a
             where not exists (select 1 from kod k where k.ogrenci_id = a.id))::text

    union all select 20, '--- KOD NE ZAMAN ÜRETİLDİ / DEĞİŞTİ ---', ''
    union all select 21, 'Son 7 günde',
           (select count(*) from kod where created_at > now() - interval '7 days')::text
    union all select 22, 'Son 30 günde',
           (select count(*) from kod where created_at > now() - interval '30 days')::text
    union all select 23, 'Son 90 günde',
           (select count(*) from kod where created_at > now() - interval '90 days')::text
    union all select 24, '90 günden eski (hiç değişmemiş)',
           (select count(*) from kod where created_at <= now() - interval '90 days')::text

    union all select 30, '--- İZ KAYDI (son 90 gün) ---', ''
    union all select 31, 'kod_yenilendi — ÖĞRETMEN yeniledi',
           (select count(*) from public.denetim_izi
             where islem = 'kod_yenilendi' and zaman > now() - interval '90 days')::text
    union all select 32, 'kendi_kodu_yenilendi — ÖĞRENCİ/VELİ kendi yeniledi',
           (select count(*) from public.denetim_izi
             where islem = 'kendi_kodu_yenilendi' and zaman > now() - interval '90 days')::text
    union all select 33, 'ogrenci_pasiflestirildi — kodu silinenler',
           (select count(*) from public.denetim_izi
             where islem = 'ogrenci_pasiflestirildi' and zaman > now() - interval '90 days')::text

    union all select 40, '--- ÖĞRENCİ OTURUMLARI ---', ''
    union all select 41, 'Şu an geçerli',
           (select count(*) from public.oturumlar
             where rol = 'ogrenci' and not iptal and son_kullanma > now())::text
    union all select 42, 'Süresi dolmuş (30 gün)',
           (select count(*) from public.oturumlar
             where rol = 'ogrenci' and not iptal and son_kullanma <= now())::text
    union all select 43, 'İPTAL edilmiş (kod yenilenince / pasifleşince)',
           (select count(*) from public.oturumlar
             where rol = 'ogrenci' and iptal)::text

    union all select 50, '--- KODU OLMAYAN ÖĞRENCİLER ---', ''
    union all
      select 51,
             coalesce(sn.ad, '(sınıfsız)') || ' - ' || a.ad,
             'KOD YOK'
        from aktif a
        left join public.siniflar sn on sn.id = a.sinif_id
       where not exists (select 1 from kod k where k.ogrenci_id = a.id)
  ) t
 order by sira, olcum
 limit 200;
