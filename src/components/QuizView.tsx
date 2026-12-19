import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileUp,
  ListChecks,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  PRIORITY_META,
  QUESTION_TYPE_LABELS,
  type QuizAttempt,
  type StudyDeck,
  type ThemeId,
} from '../types/study';
import {SafeImage} from './SafeImage';
import {ThemeBar} from './ThemeBar';

const QUIZ_BANNER_IMG = '/src/assets/images/stage_quiz_spark_1797674387042.jpg';

export type QuizMode = 'karma' | 'oncelikli' | 'tekrar' | 'cikmis';

interface QuizViewProps {
  deck: StudyDeck | null;
  theme: ThemeId;
  initialMode: QuizMode;
  onChangeTheme: (theme: ThemeId) => void;
  onCompleteAttempt: (attempt: QuizAttempt) => Promise<void>;
  onGoUpload: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function QuizView({
  deck,
  theme,
  initialMode,
  onChangeTheme,
  onCompleteAttempt,
  onGoUpload,
}: QuizViewProps) {
  const [mode, setMode] = useState<QuizMode>(initialMode);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setCurrentIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setWrongIds([]);
    setFinished(false);
  }, [initialMode, deck?.id]);

  const activeQuestions = useMemo(() => {
    if (!deck) return [];
    const all = deck.questions;
    if (mode === 'oncelikli') {
      const high = all.filter(
        (q) => q.priority === 'cok_yuksek' || q.priority === 'yuksek' || q.isFromPastExam
      );
      return high.length > 0 ? high : all;
    }
    if (mode === 'cikmis') {
      return all.filter((q) => q.isFromPastExam);
    }
    if (mode === 'tekrar') {
      return all.filter((q) => deck.missedQuestionIds.includes(q.id));
    }
    return all;
  }, [deck, mode]);

  const currentQuestion = activeQuestions[currentIndex] || null;

  const handleSelectOption = useCallback(
    (optionIdx: number) => {
      if (selectedOption !== null || !currentQuestion) return;
      setSelectedOption(optionIdx);
      if (optionIdx === currentQuestion.correctIndex) {
        setCorrectCount((prev) => prev + 1);
      } else {
        setWrongIds((prev) =>
          prev.includes(currentQuestion.id) ? prev : [...prev, currentQuestion.id]
        );
      }
    },
    [selectedOption, currentQuestion]
  );

  const handleNext = useCallback(async () => {
    if (selectedOption === null || !deck) return;
    if (currentIndex + 1 < activeQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      setFinished(true);
      await onCompleteAttempt({
        id: `att_${Date.now()}`,
        deckId: deck.id,
        completedAt: new Date().toISOString(),
        total: activeQuestions.length,
        correct: correctCount,
        wrongQuestionIds: wrongIds,
        mode,
      });
    }
  }, [selectedOption, deck, currentIndex, activeQuestions.length, onCompleteAttempt, correctCount, wrongIds, mode]);

  const switchMode = (newMode: QuizMode) => {
    setMode(newMode);
    setCurrentIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setWrongIds([]);
    setFinished(false);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (finished || !currentQuestion) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toUpperCase();
      if (selectedOption === null) {
        if (key === '1' || key === 'A') handleSelectOption(0);
        if (key === '2' || key === 'B') handleSelectOption(1);
        if (key === '3' || key === 'C') handleSelectOption(2);
        if (key === '4' || key === 'D') handleSelectOption(3);
      } else if (e.key === 'Enter' || e.key === 'ArrowRight') {
        void handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, currentQuestion, selectedOption, handleSelectOption, handleNext]);

  if (!deck) {
    return (
      <div className="surface-card rounded-3xl p-10 text-center max-w-xl mx-auto my-8 space-y-4">
        <ListChecks className="w-10 h-10 mx-auto" style={{color: 'var(--accent)'}} aria-hidden="true" />
        <h2 className="font-display text-2xl font-bold" style={{color: 'var(--ink)'}}>
          Test çözmek için bir ders seti gerekli
        </h2>
        <p className="text-sm" style={{color: 'var(--ink-secondary)'}}>
          PDF veya Word notlarınızı yüklediğinizde otomatik 4 şıklı çalışma soruları oluşturulur.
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

  const pastExamCount = deck.questions.filter((q) => q.isFromPastExam).length;
  const wrongQueueCount = deck.missedQuestionIds.length;
  const scorePercent =
    activeQuestions.length > 0
      ? Math.round((correctCount / activeQuestions.length) * 100)
      : 0;

  return (
    <div className="space-y-6 pb-8 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold" style={{color: 'var(--accent)'}}>
            {deck.subject} · {deck.title}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight" style={{color: 'var(--ink)'}}>
            Şıklı Çalışma Testi
          </h1>
        </div>
        <ThemeBar theme={theme} onChangeTheme={onChangeTheme} compact />
      </div>

      {/* Mode Tabs */}
      <div
        className="flex items-center gap-1 p-1 rounded-xl overflow-x-auto max-w-full"
        style={{backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--border-hairline)'}}
        role="tablist"
      >
        {(
          [
            {id: 'oncelikli', label: 'Öncelikli Sorular'},
            {id: 'karma', label: `Tümü (${deck.questions.length})`},
            ...(pastExamCount > 0 ? [{id: 'cikmis' as QuizMode, label: `Çıkmış (${pastExamCount})`}] : []),
            ...(wrongQueueCount > 0
              ? [{id: 'tekrar' as QuizMode, label: `Yanlışlarım (${wrongQueueCount})`}]
              : []),
          ] as {id: QuizMode; label: string}[]
        ).map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchMode(tab.id)}
              className="min-h-[40px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
              style={{
                backgroundColor: active ? 'var(--surface)' : 'transparent',
                color: active ? 'var(--ink)' : 'var(--ink-secondary)',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeQuestions.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center space-y-3">
          <p className="font-semibold" style={{color: 'var(--ink)'}}>
            Bu modda şu an soru bulunmuyor.
          </p>
          <button
            type="button"
            onClick={() => switchMode('karma')}
            className="btn-primary min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold"
          >
            Tüm Sorulara Geç
          </button>
        </div>
      ) : finished ? (
        <section className="surface-card rounded-3xl overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-5 min-h-[200px] md:min-h-0">
              <SafeImage
                src={QUIZ_BANNER_IMG}
                alt="Renkli bilgi kartları illüstrasyonu"
                className="w-full h-full object-cover"
                fallbackTitle="Test Tamamlandı"
              />
            </div>
            <div className="md:col-span-7 p-6 sm:p-8 space-y-5 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-sm font-semibold" style={{color: 'var(--accent)'}}>
                <Trophy className="w-5 h-5" aria-hidden="true" />
                <span>Oturum Tamamlandı</span>
              </div>
              <h2 className="font-display text-3xl font-bold" style={{color: 'var(--ink)'}}>
                {activeQuestions.length} soruda {correctCount} doğru
                <span className="font-mono-num ml-2" style={{color: 'var(--accent)'}}>
                  (%{scorePercent})
                </span>
              </h2>
              <p className="text-sm leading-relaxed" style={{color: 'var(--ink-secondary)'}}>
                {scorePercent >= 80
                  ? 'Harika gidiyorsunuz! Bu konular sınav için oldukça sağlam görünüyor.'
                  : scorePercent >= 55
                    ? 'İyi bir temel oluşturdunuz. Yanlış yaptığınız sorulara bir tur daha bakmak netleri hızlı artırır.'
                    : 'Hiç sorun değil, önemli olan soru tarzına alışmak. Önce Odak Notları’nı gözden geçirip tekrar deneyin.'}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                {wrongIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => switchMode('tekrar')}
                    className="btn-primary min-h-[46px] px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Yanlışları Tekrar Çöz ({wrongIds.length})
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => switchMode(mode)}
                  className="btn-secondary min-h-[46px] px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
                >
                  Aynı Testi Baştan Çöz
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : currentQuestion ? (
        <section className="surface-card rounded-3xl p-5 sm:p-8 space-y-6">
          {/* Progress header */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs font-medium">
              <span className="font-mono-num" style={{color: 'var(--ink-secondary)'}}>
                Soru {currentIndex + 1} / {activeQuestions.length}
              </span>
              <span className="truncate" style={{color: 'var(--ink-muted)'}}>
                {QUESTION_TYPE_LABELS[currentQuestion.questionType]}
                <span className="mx-1.5" aria-hidden="true">·</span>
                {PRIORITY_META[currentQuestion.priority].shortLabel}
              </span>
            </div>
            <div
              className="h-2 rounded-full overflow-hidden"
              style={{backgroundColor: 'var(--surface-subtle)'}}
              role="progressbar"
              aria-valuenow={currentIndex + 1}
              aria-valuemin={1}
              aria-valuemax={activeQuestions.length}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.round(((currentIndex + 1) / activeQuestions.length) * 100)}%`,
                  backgroundColor: 'var(--accent)',
                }}
              />
            </div>
          </div>

          {/* Question Prompt */}
          <div className="space-y-2.5">
            <h2
              className="font-display text-xl sm:text-2xl font-bold leading-snug"
              style={{color: 'var(--ink)'}}
            >
              {currentQuestion.prompt}
            </h2>
            <p className="text-xs" style={{color: 'var(--ink-muted)'}}>
              {currentQuestion.examReason}
            </p>
          </div>

          {/* Options */}
          <div className="grid grid-cols-1 gap-3" role="radiogroup" aria-label="Soru şıkları">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrect = idx === currentQuestion.correctIndex;
              const revealed = selectedOption !== null;

              let bg = 'var(--surface-subtle)';
              let border = 'var(--border-hairline)';
              let textColor = 'var(--ink)';
              let badgeBg = 'var(--surface)';
              let badgeColor = 'var(--ink-secondary)';

              if (revealed) {
                if (isCorrect) {
                  bg = 'var(--success-soft)';
                  border = 'var(--success)';
                  textColor = 'var(--ink)';
                  badgeBg = 'var(--success)';
                  badgeColor = '#ffffff';
                } else if (isSelected && !isCorrect) {
                  bg = 'var(--danger-soft)';
                  border = 'var(--danger)';
                  badgeBg = 'var(--danger)';
                  badgeColor = '#ffffff';
                }
              }

              return (
                <button
                  key={`${currentQuestion.id}_${idx}`}
                  type="button"
                  onClick={() => handleSelectOption(idx)}
                  disabled={revealed}
                  className="min-h-[56px] w-full rounded-2xl px-4 py-3 text-left flex items-center gap-3.5 transition-all active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default"
                  style={{
                    backgroundColor: bg,
                    border: `1.5px solid ${border}`,
                    color: textColor,
                  }}
                >
                  <span
                    className="w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 font-mono-num"
                    style={{
                      backgroundColor: badgeBg,
                      color: badgeColor,
                      border: revealed ? 'none' : '1px solid var(--border-hairline)',
                    }}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="text-sm sm:text-base font-medium leading-snug flex-1">
                    {opt}
                  </span>
                  {revealed && isCorrect ? (
                    <span
                      className="inline-flex items-center gap-1 text-xs font-semibold shrink-0"
                      style={{color: 'var(--success)'}}
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      Doğru
                    </span>
                  ) : null}
                  {revealed && isSelected && !isCorrect ? (
                    <span
                      className="inline-flex items-center gap-1 text-xs font-semibold shrink-0"
                      style={{color: 'var(--danger)'}}
                    >
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      Yanlış
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Explanation reveal */}
          {selectedOption !== null ? (
            <div
              className="rounded-2xl p-4 sm:p-5 space-y-3"
              style={{
                backgroundColor:
                  selectedOption === currentQuestion.correctIndex
                    ? 'var(--success-soft)'
                    : 'var(--warm-soft)',
              }}
              role="status"
            >
              <p
                className="text-sm font-bold"
                style={{
                  color:
                    selectedOption === currentQuestion.correctIndex
                      ? 'var(--success)'
                      : 'var(--warm-accent)',
                }}
              >
                {selectedOption === currentQuestion.correctIndex
                  ? 'Doğru cevap! Böyle devam.'
                  : `Doğru şık: ${OPTION_LETTERS[currentQuestion.correctIndex]}`}
              </p>
              <p className="text-sm leading-relaxed" style={{color: 'var(--ink)'}}>
                {currentQuestion.explanation}
              </p>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <span className="text-xs truncate" style={{color: 'var(--ink-secondary)'}}>
                  Kaynak: {currentQuestion.sourceDocName}
                </span>
                <button
                  type="button"
                  onClick={() => void handleNext()}
                  className="btn-primary min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                >
                  {currentIndex + 1 < activeQuestions.length ? 'Sonraki Soru' : 'Sonucu Gör'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-right" style={{color: 'var(--ink-muted)'}}>
              İpucu: Klavyede A–D veya 1–4 tuşlarıyla da yanıtlayabilirsiniz.
            </p>
          )}
        </section>
      ) : null}
    </div>
  );
}
