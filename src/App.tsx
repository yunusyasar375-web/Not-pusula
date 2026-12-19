import {useCallback, useEffect, useState} from 'react';
import {
  Compass,
  FolderOpen,
  Home,
  Layers,
  ListChecks,
  WifiOff,
} from 'lucide-react';
import {FlashcardsView} from './components/FlashcardsView';
import {HomeView} from './components/HomeView';
import {InstallView} from './components/InstallView';
import {LibraryView} from './components/LibraryView';
import {QuizView, type QuizMode} from './components/QuizView';
import {RadarNotesView} from './components/RadarNotesView';
import {UploadView} from './components/UploadView';
import {useOnlineStatus} from './hooks/usePWAInstall';
import {createSampleDecks} from './lib/sampleData';
import {
  deleteDeck,
  loadActiveDeckId,
  loadDecks,
  loadSavedTheme,
  replaceAllDecks,
  saveActiveDeckId,
  saveDeck,
  saveTheme,
} from './lib/storage';
import {
  THEME_OPTIONS,
  type AppView,
  type QuizAttempt,
  type StudyDeck,
  type ThemeId,
} from './types/study';

const NAV_ITEMS: {id: AppView; label: string}[] = [
  {id: 'home', label: 'Ana Ekran'},
  {id: 'radar', label: 'Odak Notları'},
  {id: 'quiz', label: 'Test Çöz'},
  {id: 'cards', label: 'Kartlar'},
  {id: 'library', label: 'Kütüphane'},
];

const MOBILE_TABS: {id: AppView; label: string; Icon: typeof Home}[] = [
  {id: 'home', label: 'Ana', Icon: Home},
  {id: 'radar', label: 'Notlar', Icon: Compass},
  {id: 'quiz', label: 'Test', Icon: ListChecks},
  {id: 'cards', label: 'Kartlar', Icon: Layers},
  {id: 'library', label: 'Arşiv', Icon: FolderOpen},
];

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [theme, setTheme] = useState<ThemeId>(() => loadSavedTheme());
  const [decks, setDecks] = useState<StudyDeck[]>([]);
  const [activeDeckId, setActiveDeckId] = useState<string | null>(() => loadActiveDeckId());
  const [quizMode, setQuizMode] = useState<QuizMode>('oncelikli');
  const [ready, setReady] = useState(false);
  const isOnline = useOnlineStatus();

  // Apply atmospheric theme and Tailwind .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    const meta = THEME_OPTIONS.find((t) => t.id === theme);
    if (meta?.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute(
        'content',
        theme === 'night'
          ? '#0f1723'
          : theme === 'sunset'
            ? '#b44618'
            : theme === 'sage'
              ? '#1d6b45'
              : theme === 'mediterranean'
                ? '#0369a1'
                : '#0f5c6e'
      );
    }
  }, [theme]);

  // Load offline IndexedDB library on boot (seed realistic sample decks on first visit)
  useEffect(() => {
    let active = true;
    void (async () => {
      const stored = await loadDecks();
      if (!active) return;

      if (stored.length === 0) {
        const hasVisited = localStorage.getItem('notpusula_initialized_v1');
        if (!hasVisited) {
          const samples = createSampleDecks();
          await replaceAllDecks(samples);
          localStorage.setItem('notpusula_initialized_v1', '1');
          if (!active) return;
          setDecks(samples);
          setActiveDeckId(samples[0].id);
          saveActiveDeckId(samples[0].id);
        }
      } else {
        setDecks(stored);
        const savedId = loadActiveDeckId();
        const found = stored.find((d) => d.id === savedId);
        const nextId = found ? found.id : stored[0].id;
        setActiveDeckId(nextId);
        saveActiveDeckId(nextId);
      }
      setReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const activeDeck = decks.find((d) => d.id === activeDeckId) || decks[0] || null;

  const handleSelectDeck = useCallback((id: string) => {
    setActiveDeckId(id);
    saveActiveDeckId(id);
    setView('radar');
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const handleSaveDeck = useCallback(async (deck: StudyDeck) => {
    await saveDeck(deck);
    setDecks((prev) => {
      const rest = prev.filter((d) => d.id !== deck.id);
      return [deck, ...rest];
    });
    setActiveDeckId(deck.id);
    saveActiveDeckId(deck.id);
  }, []);

  const handleDeleteDeck = useCallback(
    async (deckId: string) => {
      await deleteDeck(deckId);
      setDecks((prev) => {
        const remaining = prev.filter((d) => d.id !== deckId);
        if (activeDeckId === deckId) {
          const next = remaining[0]?.id || null;
          setActiveDeckId(next);
          saveActiveDeckId(next);
        }
        return remaining;
      });
    },
    [activeDeckId]
  );

  const handleImportBackup = useCallback(
    async (importedDecks: StudyDeck[], importedTheme?: ThemeId) => {
      const mergedMap = new Map<string, StudyDeck>();
      for (const d of decks) mergedMap.set(d.id, d);
      for (const d of importedDecks) mergedMap.set(d.id, d);
      const merged = Array.from(mergedMap.values()).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt)
      );
      await replaceAllDecks(merged);
      setDecks(merged);
      if (merged[0]) {
        setActiveDeckId(merged[0].id);
        saveActiveDeckId(merged[0].id);
      }
      if (importedTheme) {
        setTheme(importedTheme);
      }
    },
    [decks]
  );

  const handleLoadSamples = useCallback(async () => {
    const samples = createSampleDecks();
    for (const s of samples) {
      await saveDeck(s);
    }
    setDecks((prev) => {
      const ids = new Set(samples.map((s) => s.id));
      return [...samples, ...prev.filter((d) => !ids.has(d.id))];
    });
    setActiveDeckId(samples[0].id);
    saveActiveDeckId(samples[0].id);
  }, []);

  const handleToggleLearned = useCallback(
    async (noteId: string) => {
      if (!activeDeck) return;
      const updated: StudyDeck = {
        ...activeDeck,
        updatedAt: new Date().toISOString(),
        notes: activeDeck.notes.map((n) =>
          n.id === noteId ? {...n, learned: !n.learned} : n
        ),
      };
      await handleSaveDeck(updated);
    },
    [activeDeck, handleSaveDeck]
  );

  const handleToggleBookmark = useCallback(
    async (noteId: string) => {
      if (!activeDeck) return;
      const updated: StudyDeck = {
        ...activeDeck,
        updatedAt: new Date().toISOString(),
        notes: activeDeck.notes.map((n) =>
          n.id === noteId ? {...n, bookmarked: !n.bookmarked} : n
        ),
      };
      await handleSaveDeck(updated);
    },
    [activeDeck, handleSaveDeck]
  );

  const handleToggleMastered = useCallback(
    async (cardId: string) => {
      if (!activeDeck) return;
      const updated: StudyDeck = {
        ...activeDeck,
        updatedAt: new Date().toISOString(),
        flashcards: activeDeck.flashcards.map((c) =>
          c.id === cardId ? {...c, mastered: !c.mastered} : c
        ),
      };
      await handleSaveDeck(updated);
    },
    [activeDeck, handleSaveDeck]
  );

  const handleCompleteAttempt = useCallback(
    async (attempt: QuizAttempt) => {
      if (!activeDeck) return;
      const updatedMissed = Array.from(
        new Set(
          attempt.mode === 'tekrar'
            ? attempt.wrongQuestionIds
            : [...activeDeck.missedQuestionIds, ...attempt.wrongQuestionIds]
        )
      );
      const updated: StudyDeck = {
        ...activeDeck,
        updatedAt: new Date().toISOString(),
        missedQuestionIds: updatedMissed,
        attempts: [attempt, ...activeDeck.attempts].slice(0, 30),
      };
      await handleSaveDeck(updated);
    },
    [activeDeck, handleSaveDeck]
  );

  const navigate = useCallback((nextView: AppView) => {
    setView(nextView);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const handleStartQuizMode = useCallback((mode: QuizMode) => {
    setQuizMode(mode);
    setView('quiz');
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Strict 3-zone Top Bar Contract */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md border-b h-14 md:h-16"
        style={{
          backgroundColor: 'var(--header-bg)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
            style={{color: 'var(--ink)'}}
          >
            NotPusula
          </button>

          {/* Zone 2: 5 clean single-line text nav links (desktop) */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Ana menü"
          >
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 ${
                    active ? 'font-semibold' : 'border-transparent hover:opacity-100 opacity-75'
                  }`}
                  style={{
                    color: active ? 'var(--ink)' : 'var(--ink-secondary)',
                    borderBottomColor: active ? 'var(--accent)' : 'transparent',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => navigate('upload')}
            className="btn-primary min-h-[38px] md:min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
          >
            Not Yükle
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-24 md:pb-12">
        {!ready ? (
          <div className="py-20 text-center text-sm" style={{color: 'var(--ink-muted)'}}>
            Çalışma alanınız hazırlanıyor...
          </div>
        ) : (
          <>
            {view === 'home' ? (
              <HomeView
                activeDeck={activeDeck}
                decks={decks}
                theme={theme}
                onChangeTheme={setTheme}
                onSelectDeck={handleSelectDeck}
                onNavigate={navigate}
                onStartQuizMode={handleStartQuizMode}
                onLoadSamples={handleLoadSamples}
                isOnline={isOnline}
              />
            ) : null}

            {view === 'upload' ? (
              <UploadView
                existingDecks={decks}
                activeDeck={activeDeck}
                onSaveDeck={handleSaveDeck}
                onFinish={(deck) => {
                  setActiveDeckId(deck.id);
                  saveActiveDeckId(deck.id);
                  navigate('radar');
                }}
              />
            ) : null}

            {view === 'radar' ? (
              <RadarNotesView
                deck={activeDeck}
                theme={theme}
                onChangeTheme={setTheme}
                onToggleLearned={handleToggleLearned}
                onToggleBookmark={handleToggleBookmark}
                onStartQuiz={() => handleStartQuizMode('oncelikli')}
                onGoUpload={() => navigate('upload')}
              />
            ) : null}

            {view === 'quiz' ? (
              <QuizView
                deck={activeDeck}
                theme={theme}
                initialMode={quizMode}
                onChangeTheme={setTheme}
                onCompleteAttempt={handleCompleteAttempt}
                onGoUpload={() => navigate('upload')}
              />
            ) : null}

            {view === 'cards' ? (
              <FlashcardsView
                deck={activeDeck}
                theme={theme}
                onChangeTheme={setTheme}
                onToggleMastered={handleToggleMastered}
                onGoUpload={() => navigate('upload')}
              />
            ) : null}

            {view === 'library' ? (
              <LibraryView
                decks={decks}
                activeDeckId={activeDeck?.id || null}
                theme={theme}
                onSelectDeck={handleSelectDeck}
                onDeleteDeck={handleDeleteDeck}
                onImportBackup={handleImportBackup}
                onLoadSamples={handleLoadSamples}
                onGoUpload={() => navigate('upload')}
              />
            ) : null}

            {view === 'install' ? (
              <InstallView theme={theme} onChangeTheme={setTheme} isOnline={isOnline} />
            ) : null}
          </>
        )}
      </main>

      {/* Quiet Footer (Desktop) */}
      <footer
        className="hidden md:block border-t py-6"
        style={{borderColor: 'var(--border-hairline)'}}
      >
        <div
          className="max-w-7xl mx-auto px-6 lg:px-8 flex items-center justify-between text-xs"
          style={{color: 'var(--ink-muted)'}}
        >
          <span>NotPusula · Verileriniz yalnızca cihazınızda saklanır</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('install')}
              className="hover:underline whitespace-nowrap"
              style={{color: 'var(--ink-secondary)'}}
            >
              Kurulum ve APK Rehberi
            </button>
            <button
              type="button"
              onClick={() => navigate('library')}
              className="hover:underline whitespace-nowrap"
              style={{color: 'var(--ink-secondary)'}}
            >
              Yedek İndir / Yükle
            </button>
          </div>
        </div>
      </footer>

      {/* Offline Toast Banner */}
      {!isOnline ? (
        <div
          className="fixed bottom-20 md:bottom-5 left-4 z-40 rounded-xl px-3.5 py-2 text-xs font-semibold flex items-center gap-2 shadow-lg"
          style={{backgroundColor: 'var(--warm-accent)', color: '#ffffff'}}
          role="status"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Çevrim dışı mod — Tüm notlarınız hazır</span>
        </div>
      ) : null}

      {/* Mobile Bottom Tab Bar (Thumb zone, compact h-16) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 backdrop-blur-md border-t pb-safe"
        style={{
          backgroundColor: 'var(--header-bg)',
          borderColor: 'var(--border-hairline)',
        }}
        aria-label="Mobil gezinme"
      >
        <div className="grid grid-cols-5 h-14">
          {MOBILE_TABS.map(({id, label, Icon}) => {
            const active = view === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors"
                style={{color: active ? 'var(--accent)' : 'var(--ink-muted)'}}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
                <span className="text-[10px] font-semibold leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
