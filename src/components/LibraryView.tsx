import {useRef, useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Download,
  FileText,
  FileUp,
  FolderOpen,
  Trash2,
  Upload,
} from 'lucide-react';
import {formatFileSize} from '../lib/fileParser';
import {exportBackupJson, parseBackupJson} from '../lib/storage';
import type {StudyDeck, ThemeId} from '../types/study';

interface LibraryViewProps {
  decks: StudyDeck[];
  activeDeckId: string | null;
  theme: ThemeId;
  onSelectDeck: (deckId: string) => void;
  onDeleteDeck: (deckId: string) => Promise<void>;
  onImportBackup: (decks: StudyDeck[], theme?: ThemeId) => Promise<void>;
  onLoadSamples: () => Promise<void>;
  onGoUpload: () => void;
}

export function LibraryView({
  decks,
  activeDeckId,
  theme,
  onSelectDeck,
  onDeleteDeck,
  onImportBackup,
  onLoadSamples,
  onGoUpload,
}: LibraryViewProps) {
  const importInputRef = useRef<HTMLInputElement>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{type: 'ok' | 'err'; text: string} | null>(null);

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    setFeedback(null);
    try {
      const payload = await parseBackupJson(file);
      await onImportBackup(payload.decks, payload.theme);
      setFeedback({
        type: 'ok',
        text: `${payload.decks.length} ders seti yedekten başarıyla geri yüklendi.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Yedek dosyası okunamadı.',
      });
    }
  };

  return (
    <div className="space-y-6 pb-8 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold" style={{color: 'var(--accent)'}}>
            Cihaz içi arşiv · {decks.length} ders seti
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight" style={{color: 'var(--ink)'}}>
            Ders Kütüphanem
          </h1>
          <p className="text-sm max-w-2xl" style={{color: 'var(--ink-secondary)'}}>
            Yüklediğiniz notları ve test ilerlemenizi tamamen bu cihazda saklarsınız. Bilgisayar ve telefon arasında taşımak için yedek alıp geri yükleyebilirsiniz.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoUpload}
          className="btn-primary min-h-[46px] px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap self-start sm:self-auto"
        >
          <FileUp className="w-4 h-4" />
          Yeni Set Oluştur
        </button>
      </div>

      {/* Offline Backup / Transfer panel */}
      <section className="surface-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold" style={{color: 'var(--ink)'}}>
            Bilgisayar ↔ Telefon Veri Aktarımı
          </h2>
          <p className="text-xs leading-relaxed" style={{color: 'var(--ink-secondary)'}}>
            İnternete veya bulut hesabına gerek kalmadan tüm notlarınızı ve testlerinizi tek bir JSON dosyasıyla yedekleyin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              exportBackupJson(decks, theme);
              setFeedback({type: 'ok', text: 'Yedek dosyası cihazınıza indirildi.'});
            }}
            disabled={decks.length === 0}
            className="btn-secondary min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Yedek İndir
          </button>

          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              void handleImportFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="btn-secondary min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            Yedek Yükle
          </button>
        </div>
      </section>

      {feedback ? (
        <div
          className="rounded-xl p-4 flex items-center gap-2.5 text-sm"
          style={{
            backgroundColor: feedback.type === 'ok' ? 'var(--success-soft)' : 'var(--danger-soft)',
            color: feedback.type === 'ok' ? 'var(--success)' : 'var(--danger)',
          }}
          role="status"
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {/* Deck List */}
      {decks.length === 0 ? (
        <div className="surface-card rounded-3xl p-10 text-center space-y-4">
          <FolderOpen className="w-10 h-10 mx-auto" style={{color: 'var(--ink-muted)'}} />
          <h2 className="font-display text-xl font-bold" style={{color: 'var(--ink)'}}>
            Kütüphaneniz şu an boş
          </h2>
          <p className="text-sm max-w-md mx-auto" style={{color: 'var(--ink-secondary)'}}>
            Kendi PDF veya Word notlarınızı yükleyin ya da örnek ders setleriyle uygulamayı hemen deneyin.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onGoUpload}
              className="btn-primary min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              Not Yükle
            </button>
            <button
              type="button"
              onClick={() => void onLoadSamples()}
              className="btn-secondary min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
            >
              <Compass className="w-4 h-4" />
              Örnek Setleri Yükle
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {decks.map((deck) => {
            const isSelected = deck.id === activeDeckId;
            const totalSize = deck.documents.reduce((acc, d) => acc + d.sizeBytes, 0);
            const learned = deck.notes.filter((n) => n.learned).length;
            const isConfirming = confirmDeleteId === deck.id;

            return (
              <article
                key={deck.id}
                className="surface-card rounded-2xl p-5 sm:p-6 space-y-4"
                style={{
                  borderColor: isSelected ? 'var(--accent)' : 'var(--border-hairline)',
                  borderWidth: isSelected ? '1.5px' : '1px',
                }}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-xs font-medium" style={{color: 'var(--ink-muted)'}}>
                      <span>{deck.subject}</span>
                      {deck.isSample ? <span> · Örnek set</span> : null}
                      {isSelected ? (
                        <span className="font-semibold" style={{color: 'var(--accent)'}}>
                          {' '}· Aktif ders
                        </span>
                      ) : null}
                    </div>
                    <h3 className="font-display text-xl font-bold truncate" style={{color: 'var(--ink)'}}>
                      {deck.title}
                    </h3>
                    <p className="text-xs font-mono-num" style={{color: 'var(--ink-secondary)'}}>
                      {deck.notes.length} not ({learned} öğrenildi) · {deck.questions.length} soru ·{' '}
                      {deck.flashcards.length} kart · {formatFileSize(totalSize)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectDeck(deck.id)}
                      className={
                        isSelected
                          ? 'btn-secondary min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap'
                          : 'btn-primary min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap'
                      }
                    >
                      {isSelected ? 'Çalışmaya Devam Et' : 'Bu Dersi Seç'}
                    </button>

                    {isConfirming ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteDeck(deck.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold text-white whitespace-nowrap"
                          style={{backgroundColor: 'var(--danger)'}}
                        >
                          Silmeyi Onayla
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="btn-secondary min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap"
                        >
                          Vazgeç
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(deck.id)}
                        className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center hover:opacity-75"
                        style={{color: 'var(--danger)', backgroundColor: 'var(--danger-soft)'}}
                        aria-label={`${deck.title} setini sil`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div
                  className="pt-3 border-t flex flex-wrap gap-x-4 gap-y-2 text-xs"
                  style={{borderColor: 'var(--border-hairline)', color: 'var(--ink-secondary)'}}
                >
                  {deck.documents.map((doc) => (
                    <span key={doc.id} className="inline-flex items-center gap-1.5">
                      <FileText
                        className="w-3.5 h-3.5 shrink-0"
                        style={{color: doc.role === 'exam' ? 'var(--warm-accent)' : 'var(--accent)'}}
                        aria-hidden="true"
                      />
                      <span className="truncate max-w-[220px]">{doc.name}</span>
                      <span style={{color: 'var(--ink-muted)'}}>
                        ({doc.role === 'exam' ? 'Çıkmış soru' : 'Ders notu'})
                      </span>
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
