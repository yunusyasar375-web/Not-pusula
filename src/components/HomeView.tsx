import {
  ArrowRight,
  Compass,
  Download,
  FileUp,
  Layers,
  ListChecks,
  RotateCcw,
  WifiOff,
} from 'lucide-react';
import type {AppView, StudyDeck, ThemeId} from '../types/study';
import {SafeImage} from './SafeImage';
import {ThemeBar} from './ThemeBar';

const HERO_IMG = '/src/assets/images/hero_study_compass_1797674387249.jpg';
const RADAR_IMG = '/src/assets/images/stage_notes_radar_1797674388090.jpg';
const QUIZ_IMG = '/src/assets/images/stage_quiz_spark_1797674387042.jpg';
const CARDS_IMG = '/src/assets/images/stage_flashcards_deck_1797674388416.jpg';

interface HomeViewProps {
  activeDeck: StudyDeck | null;
  decks: StudyDeck[];
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  onSelectDeck: (id: string) => void;
  onNavigate: (view: AppView) => void;
  onStartQuizMode: (mode: 'karma' | 'oncelikli' | 'tekrar' | 'cikmis') => void;
  onLoadSamples: () => void;
  isOnline: boolean;
}

export function HomeView({
  activeDeck,
  decks,
  theme,
  onChangeTheme,
  onSelectDeck,
  onNavigate,
  onStartQuizMode,
  onLoadSamples,
  isOnline,
}: HomeViewProps) {
  const highPriorityCount = activeDeck
    ? activeDeck.notes.filter(
        (n) => n.priority === 'cok_yuksek' || n.priority === 'yuksek'
      ).length
    : 0;
  const learnedCount = activeDeck
    ? activeDeck.notes.filter((n) => n.learned).length
    : 0;
  const masteredCards = activeDeck
    ? activeDeck.flashcards.filter((c) => c.mastered).length
    : 0;
  const totalAttempts = activeDeck ? activeDeck.attempts.length : 0;
  const avgScore =
    activeDeck && totalAttempts > 0
      ? Math.round(
          activeDeck.attempts.reduce(
            (sum, a) => sum + (a.total > 0 ? (a.correct / a.total) * 100 : 0),
            0
          ) / totalAttempts
        )
      : null;

  return (
    <div className="space-y-8 pb-8">
      {/* Workspace ambient controls bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
        <ThemeBar theme={theme} onChangeTheme={onChangeTheme} compact />
        <div
          className="flex items-center gap-3 text-xs font-medium whitespace-nowrap"
          style={{color: 'var(--ink-muted)'}}
        >
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
            {isOnline ? 'Çevrim dışına hazır' : 'Çevrim dışı çalışılıyor'}
          </span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('install')}
            className="inline-flex items-center gap-1 hover:underline whitespace-nowrap shrink-0 min-h-[36px]"
            style={{color: 'var(--accent)'}}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Telefona / Bilgisayara Kur
          </button>
        </div>
      </div>

      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 surface-card rounded-3xl p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p
              className="text-xs font-semibold tracking-wide"
              style={{color: 'var(--accent)'}}
            >
              Tamamen çevrim dışı çalışma stüdyosu
              {activeDeck ? ` · ${activeDeck.subject}` : ''}
            </p>
            <h1
              className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold leading-[1.12] tracking-tight"
              style={{color: 'var(--ink)'}}
            >
              {activeDeck
                ? `${activeDeck.title} için sınav pusulanız hazır.`
                : 'Notlarınızı yükleyin, çıkabilecek soruları çevrim dışı çalışın.'}
            </h1>
            <p
              className="text-base leading-relaxed max-w-xl"
              style={{color: 'var(--ink-secondary)'}}
            >
              {activeDeck
                ? activeDeck.analysis.focusHint
                : 'PDF veya Word ders notlarınızı geçmiş yılların çıkmış sorularıyla karşılaştırıp öncelikli küçük notlara, çoktan seçmeli testlere ve bilgi kartlarına dönüştürün. İnternet gerekmez.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {activeDeck ? (
              <>
                <button
                  type="button"
                  onClick={() => onStartQuizMode('oncelikli')}
                  className="btn-primary min-h-[48px] px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <ListChecks className="w-4 h-4" aria-hidden="true" />
                  Öncelikli Teste Başla
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="btn-secondary min-h-[48px] px-5 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <FileUp className="w-4 h-4" aria-hidden="true" />
                  PDF / Word Yükle
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="btn-primary min-h-[48px] px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <FileUp className="w-4 h-4" aria-hidden="true" />
                  İlk Notumu Yükle
                </button>
                <button
                  type="button"
                  onClick={onLoadSamples}
                  className="btn-secondary min-h-[48px] px-5 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  Örnek Seti İncele
                </button>
              </>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl overflow-hidden surface-card relative min-h-[240px] lg:min-h-0">
          <SafeImage
            src={HERO_IMG}
            alt="Güneşli çalışma masasında renkli ayrılmış ders notları ve pirinç pusula illüstrasyonu"
            className="w-full h-full object-cover lg:h-full"
            fallbackTitle="NotPusula Çalışma Masası"
          />
          <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/75 via-black/35 to-transparent text-white">
            <p className="text-sm font-semibold leading-snug">
              Renkli görseller ve 5 farklı çalışma fonu
            </p>
            <p className="text-xs text-white/85 mt-0.5">
              Tüm PDF, Word ve test verileriniz cihazınızda saklanır.
            </p>
          </div>
        </div>
      </section>

      {/* Active deck 4-column summary strip (below the hero split) */}
      {activeDeck ? (
        <section
          aria-label="Aktif ders özeti"
          className="surface-card rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x"
          style={{borderColor: 'var(--border-hairline)'}}
        >
          <div className="p-5" style={{borderColor: 'var(--border-hairline)'}}>
            <p className="text-xs font-medium" style={{color: 'var(--ink-muted)'}}>
              Öncelikli Odak Notu
            </p>
            <p className="font-mono-num text-2xl sm:text-3xl font-semibold mt-1" style={{color: 'var(--ink)'}}>
              {highPriorityCount}
              <span className="text-sm font-normal ml-1.5" style={{color: 'var(--ink-muted)'}}>
                / {activeDeck.notes.length}
              </span>
            </p>
            <p className="text-xs mt-1" style={{color: 'var(--ink-secondary)'}}>
              {learnedCount} tanesi öğrenildi
            </p>
          </div>

          <div className="p-5 border-l lg:border-l-0" style={{borderColor: 'var(--border-hairline)'}}>
            <p className="text-xs font-medium" style={{color: 'var(--ink-muted)'}}>
              Hazır Test Sorusu
            </p>
            <p className="font-mono-num text-2xl sm:text-3xl font-semibold mt-1" style={{color: 'var(--ink)'}}>
              {activeDeck.questions.length}
            </p>
            <p className="text-xs mt-1" style={{color: 'var(--ink-secondary)'}}>
              {activeDeck.analysis.hasPastExams
                ? `${activeDeck.analysis.totalExamQuestionsDetected} çıkmış soru incelendi`
                : 'Çıkmış soru henüz eklenmedi'}
            </p>
          </div>

          <div className="p-5" style={{borderColor: 'var(--border-hairline)'}}>
            <p className="text-xs font-medium" style={{color: 'var(--ink-muted)'}}>
              Bilgi Kartları
            </p>
            <p className="font-mono-num text-2xl sm:text-3xl font-semibold mt-1" style={{color: 'var(--ink)'}}>
              {masteredCards}
              <span className="text-sm font-normal ml-1.5" style={{color: 'var(--ink-muted)'}}>
                / {activeDeck.flashcards.length}
              </span>
            </p>
            <p className="text-xs mt-1" style={{color: 'var(--ink-secondary)'}}>
              Kavranan kart sayısı
            </p>
          </div>

          <div className="p-5 border-l lg:border-l-0" style={{borderColor: 'var(--border-hairline)'}}>
            <p className="text-xs font-medium" style={{color: 'var(--ink-muted)'}}>
              Test Başarısı
            </p>
            <p className="font-mono-num text-2xl sm:text-3xl font-semibold mt-1" style={{color: 'var(--ink)'}}>
              {avgScore !== null ? `%${avgScore}` : '—'}
            </p>
            <p className="text-xs mt-1" style={{color: 'var(--ink-secondary)'}}>
              {activeDeck.missedQuestionIds.length > 0
                ? `${activeDeck.missedQuestionIds.length} yanlış tekrar bekliyor`
                : totalAttempts > 0
                  ? `${totalAttempts} deneme tamamlandı`
                  : 'Henüz deneme çözülmedi'}
            </p>
          </div>
        </section>
      ) : null}

      {/* Three visual study modules */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight" style={{color: 'var(--ink)'}}>
              Çalışma Modları
            </h2>
            <p className="text-sm mt-0.5" style={{color: 'var(--ink-secondary)'}}>
              İstediğiniz yöntemle sıkılmadan ilerleyin.
            </p>
          </div>
          {activeDeck && activeDeck.missedQuestionIds.length > 0 ? (
            <button
              type="button"
              onClick={() => onStartQuizMode('tekrar')}
              className="btn-secondary min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Yanlışlarımı Tekrar Çöz ({activeDeck.missedQuestionIds.length})
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <button
            type="button"
            onClick={() => onNavigate(activeDeck ? 'radar' : 'upload')}
            className="surface-card rounded-2xl overflow-hidden text-left flex flex-col group transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <div className="aspect-[4/3] w-full overflow-hidden">
              <SafeImage
                src={RADAR_IMG}
                alt="Renkli ayraçlarla işaretlenmiş çalışma defteri illüstrasyonu"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                fallbackTitle="Odak Notları"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium" style={{color: 'var(--ink-muted)'}}>
                  {activeDeck ? `${highPriorityCount} yüksek öncelik · Çıkmış soru eşleşmeli` : 'Konu Tahmini'}
                </p>
                <h3 className="font-display text-xl font-bold" style={{color: 'var(--ink)'}}>
                  Odak Notları
                </h3>
                <p className="text-sm leading-relaxed" style={{color: 'var(--ink-secondary)'}}>
                  Önceki sınavlara göre hangi bölümlerin neden ve nasıl sorulabileceğini küçük kartlarla görün.
                </p>
              </div>
              <span
                className="inline-flex items-center gap-1.5 text-sm font-semibold"
                style={{color: 'var(--accent)'}}
              >
                <Compass className="w-4 h-4" aria-hidden="true" />
                {activeDeck ? 'Notları Aç' : 'Not Yükle'}
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => (activeDeck ? onStartQuizMode('karma') : onNavigate('upload'))}
            className="surface-card rounded-2xl overflow-hidden text-left flex flex-col group transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <div className="aspect-[4/3] w-full overflow-hidden">
              <SafeImage
                src={QUIZ_IMG}
                alt="Renkli bilgi kartları ve pirinç büyüteç illüstrasyonu"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                fallbackTitle="Şıklı Test"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium" style={{color: 'var(--ink-muted)'}}>
                  {activeDeck ? `${activeDeck.questions.length} şıklı soru · Anında açıklama` : 'Çoktan Seçmeli'}
                </p>
                <h3 className="font-display text-xl font-bold" style={{color: 'var(--ink)'}}>
                  Şıklı Çalışma Testi
                </h3>
                <p className="text-sm leading-relaxed" style={{color: 'var(--ink-secondary)'}}>
                  Tanım, kavram, tarih/sayı ve çıkmış soru tarzında dört şıklı soruları renkli arayüzde çözün.
                </p>
              </div>
              <span
                className="inline-flex items-center gap-1.5 text-sm font-semibold"
                style={{color: 'var(--accent)'}}
              >
                <ListChecks className="w-4 h-4" aria-hidden="true" />
                {activeDeck ? 'Testi Başlat' : 'Başlamak için Yükle'}
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate(activeDeck ? 'cards' : 'upload')}
            className="surface-card rounded-2xl overflow-hidden text-left flex flex-col group transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <div className="aspect-[4/3] w-full overflow-hidden">
              <SafeImage
                src={CARDS_IMG}
                alt="Çay fincanı yanında yelpaze şeklinde dizilmiş renkli bilgi kartları illüstrasyonu"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                fallbackTitle="Bilgi Kartları"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium" style={{color: 'var(--ink-muted)'}}>
                  {activeDeck ? `${activeDeck.flashcards.length} kart · Hızlı tekrar` : 'Sınav Öncesi'}
                </p>
                <h3 className="font-display text-xl font-bold" style={{color: 'var(--ink)'}}>
                  Bilgi Kartları
                </h3>
                <p className="text-sm leading-relaxed" style={{color: 'var(--ink-secondary)'}}>
                  Kartları çevirerek kilit kavramları ve tanımları hızlıca yoklayın, ezberlediklerinizi işaretleyin.
                </p>
              </div>
              <span
                className="inline-flex items-center gap-1.5 text-sm font-semibold"
                style={{color: 'var(--accent)'}}
              >
                <Layers className="w-4 h-4" aria-hidden="true" />
                {activeDeck ? 'Kartlara Geç' : 'Not Yükle'}
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* Deck Switcher Strip */}
      {decks.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold" style={{color: 'var(--ink)'}}>
              Kayıtlı Ders Setleriniz
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="text-xs font-semibold hover:underline whitespace-nowrap min-h-[36px]"
              style={{color: 'var(--accent)'}}
            >
              Tümünü Yönet
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {decks.slice(0, 6).map((deck) => {
              const isSelected = activeDeck?.id === deck.id;
              return (
                <button
                  key={deck.id}
                  type="button"
                  onClick={() => onSelectDeck(deck.id)}
                  className="surface-card rounded-2xl p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    borderColor: isSelected ? 'var(--accent)' : 'var(--border-hairline)',
                    borderWidth: isSelected ? '1.5px' : '1px',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 text-xs" style={{color: 'var(--ink-muted)'}}>
                    <span>
                      {deck.subject}
                      {deck.isSample ? ' · Örnek set' : ''}
                    </span>
                    {isSelected ? (
                      <span className="font-semibold" style={{color: 'var(--accent)'}}>
                        Aktif
                      </span>
                    ) : null}
                  </div>
                  <h3 className="font-display text-base font-bold mt-1.5 truncate" style={{color: 'var(--ink)'}}>
                    {deck.title}
                  </h3>
                  <p className="text-xs font-mono-num mt-2" style={{color: 'var(--ink-secondary)'}}>
                    {deck.questions.length} soru · {deck.notes.length} not · {deck.documents.length} dosya
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
