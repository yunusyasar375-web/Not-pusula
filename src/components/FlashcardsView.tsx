import {useEffect, useMemo, useState} from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileUp,
  Layers,
  RotateCw,
} from 'lucide-react';
import {PRIORITY_META, type StudyDeck, type ThemeId} from '../types/study';
import {ThemeBar} from './ThemeBar';

interface FlashcardsViewProps {
  deck: StudyDeck | null;
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  onToggleMastered: (cardId: string) => void;
  onGoUpload: () => void;
}

export function FlashcardsView({
  deck,
  theme,
  onChangeTheme,
  onToggleMastered,
  onGoUpload,
}: FlashcardsViewProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'remaining'>('all');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const cards = useMemo(() => {
    if (!deck) return [];
    if (filterMode === 'remaining') {
      return deck.flashcards.filter((c) => !c.mastered);
    }
    return deck.flashcards;
  }, [deck, filterMode]);

  useEffect(() => {
    setIndex(0);
    setFlipped(false);
  }, [deck?.id, filterMode]);

  const safeIndex = cards.length > 0 ? Math.min(index, cards.length - 1) : 0;
  const activeCard = cards[safeIndex] || null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!activeCard) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        setFlipped(false);
        setIndex((i) => (i + 1) % cards.length);
      } else if (e.key === 'ArrowLeft') {
        setFlipped(false);
        setIndex((i) => (i - 1 + cards.length) % cards.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeCard, cards.length]);

  if (!deck) {
    return (
      <div className="surface-card rounded-3xl p-10 text-center max-w-xl mx-auto my-8 space-y-4">
        <Layers className="w-10 h-10 mx-auto" style={{color: 'var(--accent)'}} aria-hidden="true" />
        <h2 className="font-display text-2xl font-bold" style={{color: 'var(--ink)'}}>
          Bilgi kartı bulunmuyor
        </h2>
        <p className="text-sm" style={{color: 'var(--ink-secondary)'}}>
          Ders notu yüklediğinizde kilit kavram ve tanımlar otomatik olarak çevrilebilir kartlara dönüşür.
        </p>
        <button
          type="button"
          onClick={onGoUpload}
          className="btn-primary min-h-[46px] px-6 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
        >
          <FileUp className="w-4 h-4" />
          Not Yükle
        </button>
      </div>
    );
  }

  const masteredCount = deck.flashcards.filter((c) => c.mastered).length;

  return (
    <div className="space-y-6 pb-8 max-w-3xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold" style={{color: 'var(--accent)'}}>
            {deck.subject} · {masteredCount} / {deck.flashcards.length} kart kavrandı
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight" style={{color: 'var(--ink)'}}>
            Bilgi Kartları
          </h1>
        </div>
        <ThemeBar theme={theme} onChangeTheme={onChangeTheme} compact />
      </div>

      <div
        className="inline-flex items-center gap-1 p-1 rounded-xl"
        style={{backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--border-hairline)'}}
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={filterMode === 'all'}
          onClick={() => setFilterMode('all')}
          className="min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap"
          style={{
            backgroundColor: filterMode === 'all' ? 'var(--surface)' : 'transparent',
            color: filterMode === 'all' ? 'var(--ink)' : 'var(--ink-secondary)',
          }}
        >
          Tüm Kartlar ({deck.flashcards.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filterMode === 'remaining'}
          onClick={() => setFilterMode('remaining')}
          className="min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap"
          style={{
            backgroundColor: filterMode === 'remaining' ? 'var(--surface)' : 'transparent',
            color: filterMode === 'remaining' ? 'var(--ink)' : 'var(--ink-secondary)',
          }}
        >
          Tekrar Edilecekler ({deck.flashcards.length - masteredCount})
        </button>
      </div>

      {!activeCard ? (
        <div className="surface-card rounded-3xl p-10 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 mx-auto" style={{color: 'var(--success)'}} />
          <h2 className="font-display text-xl font-bold" style={{color: 'var(--ink)'}}>
            Tüm kartları kavradınız!
          </h2>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className="btn-secondary min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold"
          >
            Tüm Kartları Yeniden Gör
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between text-xs font-mono-num" style={{color: 'var(--ink-muted)'}}>
            <span>
              Kart {safeIndex + 1} / {cards.length}
            </span>
            <span>
              {activeCard.patternLabel} · {PRIORITY_META[activeCard.priority].shortLabel}
            </span>
          </div>

          {/* 3D Flip Card */}
          <div className="flip-scene">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="w-full text-left block focus-visible:outline-2 focus-visible:outline-offset-4 rounded-3xl"
              aria-label={flipped ? 'Kartın ön yüzünü göster' : 'Kartın cevabını görmek için çevir'}
            >
              <div className={`flip-card min-h-[290px] sm:min-h-[320px] ${flipped ? 'is-flipped' : ''}`}>
                {/* Front Face */}
                <div
                  className="flip-face surface-card rounded-3xl p-7 sm:p-10 min-h-[290px] sm:min-h-[320px] flex flex-col justify-between"
                  style={{
                    background:
                      'linear-gradient(145deg, var(--surface) 0%, var(--accent-soft) 100%)',
                  }}
                >
                  <span className="text-xs font-semibold" style={{color: 'var(--accent)'}}>
                    Kavram / Soru
                  </span>
                  <p
                    className="font-display text-2xl sm:text-3xl font-bold leading-snug text-center my-6"
                    style={{color: 'var(--ink)'}}
                  >
                    {activeCard.front}
                  </p>
                  <span
                    className="text-xs font-medium inline-flex items-center justify-center gap-1.5"
                    style={{color: 'var(--ink-muted)'}}
                  >
                    <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Cevabı görmek için dokunun
                  </span>
                </div>

                {/* Back Face */}
                <div
                  className="flip-face flip-face-back surface-card rounded-3xl p-7 sm:p-10 min-h-[290px] sm:min-h-[320px] absolute inset-0 flex flex-col justify-between"
                  style={{
                    background:
                      'linear-gradient(145deg, var(--surface) 0%, var(--warm-soft) 100%)',
                  }}
                >
                  <span className="text-xs font-semibold" style={{color: 'var(--warm-accent)'}}>
                    Açıklama / Yanıt
                  </span>
                  <p
                    className="text-base sm:text-lg font-medium leading-relaxed text-center my-4"
                    style={{color: 'var(--ink)'}}
                  >
                    {activeCard.back}
                  </p>
                  <span className="text-xs text-center" style={{color: 'var(--ink-muted)'}}>
                    {activeCard.hint} · {activeCard.sourceDocName}
                  </span>
                </div>
              </div>
            </button>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setIndex((i) => (i - 1 + cards.length) % cards.length);
              }}
              className="btn-secondary min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              Önceki
            </button>

            <button
              type="button"
              onClick={() => onToggleMastered(activeCard.id)}
              className="min-h-[46px] px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              style={{
                backgroundColor: activeCard.mastered ? 'var(--success-soft)' : 'var(--accent)',
                color: activeCard.mastered ? 'var(--success)' : 'var(--accent-ink)',
                border: activeCard.mastered ? '1px solid var(--success)' : '1px solid transparent',
              }}
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              {activeCard.mastered ? 'Kavrandı ✓' : 'Ezberledim'}
            </button>

            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setIndex((i) => (i + 1) % cards.length);
              }}
              className="btn-secondary min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5"
            >
              Sonraki
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
