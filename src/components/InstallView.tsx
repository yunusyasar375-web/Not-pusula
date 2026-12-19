import {
  CheckCircle2,
  Download,
  Laptop,
  Package,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import type {ThemeId} from '../types/study';
import {ThemeBar} from './ThemeBar';

interface InstallViewProps {
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  isOnline: boolean;
}

export function InstallView({theme, onChangeTheme, isOnline}: InstallViewProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();

  return (
    <div className="space-y-6 pb-8 max-w-4xl mx-auto">
      <div className="space-y-2">
        <p className="text-xs font-semibold" style={{color: 'var(--accent)'}}>
          Telefon ve Bilgisayar Kurulumu
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight" style={{color: 'var(--ink)'}}>
          Çevrim Dışı Uygulama Olarak Kur
        </h1>
        <p className="text-sm sm:text-base max-w-2xl" style={{color: 'var(--ink-secondary)'}}>
          NotPusula bir PWA (İlerici Web Uygulaması) olarak hazırlanmıştır. Telefonunuza ve bilgisayarınıza tek tıkla kurulur, ana ekrana simge ekler ve internet kesilse bile sorunsuz açılır.
        </p>
      </div>

      {/* Primary install card */}
      <section className="surface-card rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold" style={{color: 'var(--success)'}}>
            <WifiOff className="w-4 h-4" aria-hidden="true" />
            <span>{isOnline ? 'Çevrim dışı önbellek aktif' : 'Şu an çevrim dışı moddasınız'}</span>
          </div>
          <h2 className="font-display text-2xl font-bold" style={{color: 'var(--ink)'}}>
            {isInstalled
              ? 'Uygulama bu cihaza kurulmuş görünüyor'
              : 'Bu Cihaza Uygulama Olarak Yükle'}
          </h2>
          <p className="text-sm max-w-xl" style={{color: 'var(--ink-secondary)'}}>
            {isInstalled
              ? 'Tarayıcı çubuğu olmadan, tam ekran ve internet olmadan çalışmaya hazırsınız.'
              : isInstallable
                ? 'Aşağıdaki düğmeyle NotPusula’yı masaüstüne veya telefon ana ekranına ekleyebilirsiniz.'
                : 'Tarayıcınızın menüsünden “Uygulamayı yükle” veya “Ana ekrana ekle” seçeneğini kullanabilirsiniz.'}
          </p>
        </div>

        {!isInstalled && isInstallable ? (
          <button
            type="button"
            onClick={() => void install()}
            className="btn-primary min-h-[48px] px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Hemen Kur
          </button>
        ) : isInstalled ? (
          <span
            className="inline-flex items-center gap-2 text-sm font-semibold shrink-0"
            style={{color: 'var(--success)'}}
          >
            <CheckCircle2 className="w-5 h-5" />
            Kurulu
          </span>
        ) : null}
      </section>

      {/* Guides Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="surface-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5" style={{color: 'var(--accent)'}} aria-hidden="true" />
            <h3 className="font-display text-lg font-bold" style={{color: 'var(--ink)'}}>
              Android Telefonda Kurulum
            </h3>
          </div>
          <ol className="text-sm space-y-2 list-decimal list-inside leading-relaxed" style={{color: 'var(--ink-secondary)'}}>
            <li>Bu sayfayı Android’de <strong>Chrome</strong> ile açın.</li>
            <li>Sağ üstteki üç nokta menüsüne dokunun.</li>
            <li><strong>Uygulamayı yükle</strong> veya <strong>Ana ekrana ekle</strong> seçeneğine basın.</li>
            <li>Uygulama telefonunuza simge olarak eklenir; uçak modunda bile tüm PDF/Word testleriniz açılır.</li>
          </ol>
          {isIOS ? (
            <p
              className="text-xs rounded-xl p-3 mt-2"
              style={{backgroundColor: 'var(--accent-soft)', color: 'var(--ink)'}}
            >
              <strong>iPhone / iPad için:</strong> Safari alt menüsündeki <strong>Paylaş</strong> simgesine dokunup <strong>Ana Ekrana Ekle</strong> seçeneğini seçin.
            </p>
          ) : null}
        </section>

        <section className="surface-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2.5">
            <Laptop className="w-5 h-5" style={{color: 'var(--accent)'}} aria-hidden="true" />
            <h3 className="font-display text-lg font-bold" style={{color: 'var(--ink)'}}>
              Bilgisayarda Kurulum
            </h3>
          </div>
          <ol className="text-sm space-y-2 list-decimal list-inside leading-relaxed" style={{color: 'var(--ink-secondary)'}}>
            <li><strong>Chrome</strong> veya <strong>Edge</strong> adres çubuğunun sağındaki yükleme simgesine tıklayın.</li>
            <li><strong>Yükle</strong> düğmesine onay verin.</li>
            <li>NotPusula kendi penceresiyle bağımsız bir masaüstü uygulaması gibi açılır ve çevrim dışı çalışır.</li>
          </ol>
        </section>
      </div>

      {/* Honest APK guide */}
      <section className="surface-card rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <Package className="w-5 h-5" style={{color: 'var(--warm-accent)'}} aria-hidden="true" />
          <h3 className="font-display text-lg font-bold" style={{color: 'var(--ink)'}}>
            Doğrudan .APK Dosyası İsterseniz
          </h3>
        </div>
        <p className="text-sm leading-relaxed" style={{color: 'var(--ink-secondary)'}}>
          Tarayıcıdan yüklediğinizde uygulama zaten bir Android uygulaması gibi çalışır ve APK dosyası indirmeye gerek kalmaz. Yine de başka cihazlara dosya olarak gönderebileceğiniz ayrı bir <strong>.apk</strong> paketi oluşturmak isterseniz şu iki ücretsiz yolu kullanabilirsiniz:
        </p>
        <ul className="text-sm space-y-1.5 list-disc list-inside leading-relaxed" style={{color: 'var(--ink-secondary)'}}>
          <li>
            <strong>PWABuilder:</strong> Uygulamanın yayınlanan web adresini PWABuilder sitesine girerek imzalı Android APK / AAB paketi (Trusted Web Activity) üretebilirsiniz.
          </li>
          <li>
            <strong>Capacitor:</strong> Proje kaynak kodunu indirdikten sonra Capacitor ile Android Studio’ya aktarıp doğrudan çevrim dışı APK derleyebilirsiniz.
          </li>
        </ul>
      </section>

      {/* Windows .exe guide */}
      <section className="surface-card rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <Laptop className="w-5 h-5" style={{color: 'var(--accent)'}} aria-hidden="true" />
          <h3 className="font-display text-lg font-bold" style={{color: 'var(--ink)'}}>
            Bilgisayarda Doğrudan .EXE Dosyası Oluşturma
          </h3>
        </div>
        <p className="text-sm leading-relaxed" style={{color: 'var(--ink-secondary)'}}>
          Projenin içine tamamen çevrim dışı çalışan <strong>Electron</strong> masaüstü yapılandırması eklendi (dış internet istekleri kapalıdır). Kaynak kodu bilgisayarınıza indirip Node.js ile şu adımları çalıştırdığınızda <strong>release</strong> klasöründe hem kurulumlu hem de taşınabilir <strong>NotPusula.exe</strong> dosyası oluşur:
        </p>
        <ol className="text-sm space-y-1.5 list-decimal list-inside leading-relaxed" style={{color: 'var(--ink-secondary)'}}>
          <li><code className="font-mono-num text-xs">npm install</code></li>
          <li><code className="font-mono-num text-xs">npm run build</code></li>
          <li><code className="font-mono-num text-xs">npm install --save-dev electron electron-builder</code></li>
          <li><code className="font-mono-num text-xs">npx electron-builder --win</code></li>
        </ol>
      </section>

      {/* Theme Appearance Preferences */}
      <section className="surface-card rounded-2xl p-6 space-y-3">
        <h3 className="font-display text-lg font-bold" style={{color: 'var(--ink)'}}>
          Çalışma Fonu Tercihi
        </h3>
        <p className="text-xs" style={{color: 'var(--ink-secondary)'}}>
          Seçiminiz cihazınızda hatırlanır; internet bağlantısı olmadan da aynı renkle açılır.
        </p>
        <ThemeBar theme={theme} onChangeTheme={onChangeTheme} />
      </section>
    </div>
  );
}
