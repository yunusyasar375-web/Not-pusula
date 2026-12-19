import {useMemo, useState} from 'react';
import {
  Bookmark,
  CheckCircle2,
  Circle,
  Compass,
  FileUp,
  ListChecks,
  Search,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  PRIORITY_META,
  type PriorityLevel,
  type StudyDeck,
  type ThemeId,
} from '../types/study';
import {ThemeBar} from './ThemeBar';

interface RadarNotesViewProps {
  deck: StudyDeck | null;
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  onToggleLearned: (noteId: string) => void;
  onToggleBookmark: (noteId: string) => void;
  onStartQuiz: () => void;
  onGoUpload: () => void;
}

type FilterMode = 'all' | 'cok_yuksek' | 'yuksek' | 'bookmarked' | 'unlearned';

function PriorityLabel({priority}: {priority: PriorityLevel}) {
  const meta = PRIORITY_META[priority];
  const color =
    priority === 'cok_yuksek'
      ? 'var(--danger)'
      : priority === 'yuksek'
        ? 'var(--warm-accent)'
        : priority === 'orta'
          ? 'var(--accent)'
          : 'var(--ink-muted)';

  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap"
      style={{color}}
    >
      {priority === 'cok_yuksek' || priority === 'yuksek' ? (
        <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Target className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
      {meta.shortLabel}
    </span>
  );
}

export function RadarNotesView({
  deck,
  theme,
  onChangeTheme,
  onToggleLearned,
  onToggleBookmark,
  onStartQuiz,
  onGoUpload,
}: RadarNotesViewProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [keywordFilter, setKeywordFilter] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const filteredNotes = useMemo(() => {
    if (!deck) return [];
    return deck.notes.filter((note) => {
      if (filter === 'cok_yuksek' && note.priority !== 'cok_yuksek') return false;
      if (
        filter === 'yuksek' &&
        note.priority !== 'yuksek' &&
        note.priority !== 'cok_yuksek'
      ) {
        return false;
      }
      if (filter === 'bookmarked' && !note.bookmarked) return false;
      if (filter === 'unlearned' && note.learned) return false;
      if (keywordFilter) {
        const lowerKw = keywordFilter.toLocaleLowerCase('tr-TR');
        const hay = `${note.title} ${note.excerpt} ${note.matchedKeywords.join(' ')}`.toLocaleLowerCase(
          'tr-TR'
        );
        if (!hay.includes(lowerKw)) return false;
      }
      if (query.trim()) {
        const q = query.trim().toLocaleLowerCase('tr-TR');
        const hay = `${note.title} ${note.excerpt} ${note.reason}`.toLocaleLowerCase('tr-TR');
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [deck, filter, keywordFilter, query]);

  if (!deck) {
    return (
      <div className="surface-card rounded-3xl p-10 text-center max-w-xl mx-auto my-8 space-y-4">
        <Compass className="w-10 h-10 mx-auto" style={{color: 'var(--accent)'}} aria-hidden="true" />
        <h2 className="font-display text-2xl font-bold" style={{color: 'var(--ink)'}}>
          Henüz analiz edilmiş bir ders yok
        </h2>
        <p className="text-sm" style={{color: 'var(--ink-secondary)'}}>
          PDF veya Word ders notlarınızı ve varsa çıkmış sorularınızı yükleyerek odak notlarını çıkarabilirsiniz.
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

  const maxPatternShare = Math.max(...deck.analysis.patterns.map((p) => p.share), 1);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold" style={{color: 'var(--accent)'}}>
            {deck.subject}
            <span className="mx-1.5" aria-hidden="true">·</span>
            {deck.analysis.hasPastExams
              ? `${deck.analysis.totalExamQuestionsDetected} çıkmış soru ile eşleştirildi`
              : 'İçerik yoğunluğuna göre sıralandı'}
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight" style={{color: 'var(--ink)'}}>
            {deck.title} — Odak Notları
          </h1>
          <p className="text-sm max-w-2xl" style={{color: 'var(--ink-secondary)'}}>
            {deck.analysis.focusHint}
          </p>
        </div>

        <button
          type="button"
          onClick={onStartQuiz}
          className="btn-primary min-h-[46px] px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <ListChecks className="w-4 h-4" aria-hidden="true" />
          Bu Konulardan Test Çöz
        </button>
      </div>

      <ThemeBar theme={theme} onChangeTheme={onChangeTheme} compact />

      {/* Exam Pattern Breakdown & Top Keywords */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-6 surface-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="space-y-0.5">
            <h2 className="font-display text-lg font-bold" style={{color: 'var(--ink)'}}>
              Soru Tipi Dağılımı
            </h2>
            <p className="text-xs" style={{color: 'var(--ink-muted)'}}>
              {deck.analysis.hasPastExams
                ? 'Yüklediğiniz çıkmış sınavlarda tespit edilen ağırlıklı soru kalıpları.'
                : 'Notlarınızda en çok soru çıkarılabilen bilgi türleri.'}
            </p>
          </div>

          <div className="space-y-3">
            {deck.analysis.patterns.slice(0, 5).map((pat) => (
              <div key={pat.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium" style={{color: 'var(--ink)'}}>
                    {pat.label}
                  </span>
                  <span className="font-mono-num" style={{color: 'var(--ink-muted)'}}>
                    %{pat.share} · {pat.count} eşleşme
                  </span>
                </div>
                <div
                  className="h-2.5 rounded-full overflow-hidden"
                  style={{backgroundColor: 'var(--surface-subtle)'}}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(4, Math.round((pat.share / maxPatternShare) * 100))}%`,
                      backgroundColor: 'var(--accent)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 surface-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h2 className="font-display text-lg font-bold" style={{color: 'var(--ink)'}}>
                Öne Çıkan Kavramlar
              </h2>
              <p className="text-xs" style={{color: 'var(--ink-muted)'}}>
                Bir kavrama dokunarak ilgili küçük notları filtreleyin.
              </p>
            </div>
            {keywordFilter ? (
              <button
                type="button"
                onClick={() => setKeywordFilter(null)}
                className="text-xs font-semibold hover:underline min-h-[34px] whitespace-nowrap"
                style={{color: 'var(--accent)'}}
              >
                Filtreyi Temizle
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            {deck.analysis.topKeywords.slice(0, 12).map((kw) => {
              const active = keywordFilter === kw.label;
              return (
                <button
                  key={kw.stem}
                  type="button"
                  onClick={() => setKeywordFilter(active ? null : kw.label)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'var(--surface-subtle)',
                    color: active ? 'var(--accent-ink)' : 'var(--ink)',
                    border: active ? '1px solid var(--accent)' : '1px solid var(--border-hairline)',
                  }}
                >
                  <span>{kw.label}</span>
                  <span className="font-mono-num opacity-75">
                    {deck.analysis.hasPastExams && kw.examCount > 0
                      ? `${kw.examCount}×`
                      : kw.noteCount}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          className="flex items-center gap-1 p-1 rounded-xl overflow-x-auto max-w-full"
          style={{backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--border-hairline)'}}
          role="tablist"
          aria-label="Not filtreleri"
        >
          {(
            [
              {id: 'all', label: 'Tümü'},
              {id: 'cok_yuksek', label: 'Çok Yüksek'},
              {id: 'yuksek', label: 'Öncelikli'},
              {id: 'bookmarked', label: 'Kaydedilenler'},
              {id: 'unlearned', label: 'Çalışılmayanlar'},
            ] as {id: FilterMode; label: string}[]
          ).map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(item.id)}
                className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                style={{
                  backgroundColor: active ? 'var(--surface)' : 'transparent',
                  color: active ? 'var(--ink)' : 'var(--ink-secondary)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <label className="relative flex items-center md:w-64">
          <Search
            className="w-4 h-4 absolute left-3 pointer-events-none"
            style={{color: 'var(--ink-muted)'}}
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Notlarda ara..."
            className="w-full min-h-[42px] pl-9 pr-3 rounded-xl text-sm outline-none"
            style={{
              backgroundColor: 'var(--surface)',
              color: 'var(--ink)',
              border: '1px solid var(--border-hairline)',
            }}
          />
        </label>
      </div>

      {/* Bite-sized Study Notes Grid */}
      {filteredNotes.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center space-y-2">
          <p className="font-semibold" style={{color: 'var(--ink)'}}>
            Bu filtreye uyan çalışma notu bulunamadı.
          </p>
          <p className="text-sm" style={{color: 'var(--ink-secondary)'}}>
            Farklı bir sekme veya arama kelimesi deneyebilirsiniz.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNotes.map((note) => (
            <article
              key={note.id}
              className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4 transition-opacity"
              style={{opacity: note.learned ? 0.78 : 1}}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap text-xs">
                    <PriorityLabel priority={note.priority} />
                    <span style={{color: 'var(--ink-muted)'}} aria-hidden="true">
                      ·
                    </span>
                    <span className="truncate" style={{color: 'var(--ink-muted)'}}>
                      {note.suggestedQuestionStyle}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(note.id)}
                    className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center shrink-0 transition-transform active:scale-95"
                    style={{
                      color: note.bookmarked ? 'var(--warm-accent)' : 'var(--ink-muted)',
                      backgroundColor: note.bookmarked ? 'var(--warm-soft)' : 'transparent',
                    }}
                    aria-label={note.bookmarked ? 'Kaydı kaldır' : 'Bu notu kaydet'}
                    aria-pressed={note.bookmarked}
                  >
                    <Bookmark className="w-4 h-4" fill={note.bookmarked ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <h3 className="font-display text-lg font-bold leading-snug" style={{color: 'var(--ink)'}}>
                  {note.title}
                </h3>

                <p className="text-sm leading-relaxed" style={{color: 'var(--ink-secondary)'}}>
                  {note.excerpt}
                </p>

                <p
                  className="text-xs leading-relaxed rounded-xl p-3"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--ink)',
                  }}
                >
                  <strong className="font-semibold">Neden çıkabilir? </strong>
                  {note.reason}
                </p>
              </div>

              <div
                className="pt-3 border-t flex items-center justify-between gap-3"
                style={{borderColor: 'var(--border-hairline)'}}
              >
                <span className="text-xs truncate" style={{color: 'var(--ink-muted)'}}>
                  {note.sourceDocName}
                  {note.matchedKeywords.length > 0
                    ? ` · ${note.matchedKeywords.slice(0, 2).join(', ')}`
                    : ''}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleLearned(note.id)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    backgroundColor: note.learned ? 'var(--success-soft)' : 'var(--surface-subtle)',
                    color: note.learned ? 'var(--success)' : 'var(--ink)',
                  }}
                >
                  {note.learned ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Öğrenildi
                    </>
                  ) : (
                    <>
                      <Circle className="w-3.5 h-3.5" aria-hidden="true" />
                      Öğrendim
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
