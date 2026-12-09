
// pdf.js worker'ı tip bildirimi taşımıyor; yalnız yan etkisi için
// (kendini worker kapsamına kurmak üzere) import ediliyor.
declare module 'pdfjs-dist/build/pdf.worker.min.mjs';

/**
 * `.env`'deki değişkenler — Vite'ın kendi `ImportMetaEnv`ine ekleniyor.
 *
 * Vite'ın tipinde `[key: string]: any` var; yani tanımlamazsak yazım
 * hatası (`VITE_VAPID_PUBLC`) derlemede değil CANLIDA, "anahtar yok"
 * diye ortaya çıkardı.
 */
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  /** VAPID açık anahtarı — gizli değil, bkz. `app/.env` başlığı. */
  readonly VITE_VAPID_PUBLIC: string;
}

/**
 * Yapı sırasında gömülen sürüm damgası (vite.config.ts → surumDamgasi).
 * Çalışan paketin kendi kimliği; `surum.json` ile karşılaştırılır.
 */
declare const __SEKIZ_SURUM__: string;
