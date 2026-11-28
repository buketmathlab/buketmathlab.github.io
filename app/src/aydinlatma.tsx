import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import './styles/fontlar.css';
import './styles/index.css';

import { ToastSaglayici } from './components/ui/Toast';
import { Aydinlatma } from './pages/Aydinlatma';

/**
 * Aydınlatma metninin giriş noktası — uygulamadan AYRI (tanıtım sayfasıyla
 * aynı gerekçe): adres `/yeni/aydinlatma/`, oturum gerekmiyor ve sayfa
 * sunucuya HİÇ istek atmıyor. Veli onam vermeden önce de, giriş yapmadan
 * da okuyabilmeli.
 */
const kok = document.getElementById('root');
if (!kok) throw new Error('#root bulunamadı');

/**
 * TOAST SAĞLAYICI BURADA DA GEREKİYOR: sayfanın "Yazdır" düğmesi
 * `useYazdir`den geçiyor ve ana ekrana eklenmiş uygulamada yazdırmanın
 * çalışmadığını bildirimle söylüyor. Bu sayfa uygulamanın kapsamı
 * içinde (`/yeni/aydinlatma/`), yani oraya standalone kipte de
 * girilebiliyor. Sağlayıcı yoksa `useToast` hata fırlatır ve sayfa hiç
 * açılmaz — bir yazdırma uyarısı uğruna aydınlatma metnini kaybetmek
 * olmaz.
 */
createRoot(kok).render(
  <StrictMode>
    <ToastSaglayici>
      <Aydinlatma />
    </ToastSaglayici>
  </StrictMode>,
);
