import {useRef, useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  FileText,
  FileUp,
  Loader2,
  Trash2,
} from 'lucide-react';
import {createManualDocument, formatFileSize, parseStudyFile} from '../lib/fileParser';
import {analyzeStudyDocuments} from '../lib/turkishAnalyzer';
import type {DocRole, StudyDeck, UploadedDocument} from '../types/study';

interface UploadViewProps {
  existingDecks: StudyDeck[];
  activeDeck: StudyDeck | null;
  onSaveDeck: (deck: StudyDeck) => Promise<void>;
  onFinish: (deck: StudyDeck) => void;
}

export function UploadView({
  existingDecks,
  activeDeck,
  onSaveDeck,
  onFinish,
}: UploadViewProps) {
  const [mode, setMode] = useState<'new' | 'append'>('new');
  const [targetDeckId, setTargetDeckId] = useState<string>(activeDeck?.id || existingDecks[0]?.id || '');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [noteDocs, setNoteDocs] = useState<UploadedDocument[]>([]);
  const [examDocs, setExamDocs] = useState<UploadedDocument[]>([]);
  const [manualRole, setManualRole] = useState<DocRole | null>(null);
  const [manualTitle, setManualTitle] = useState('');
  const [manualText, setManualText] = useState('');
  const [parsing, setParsing] = useState<DocRole | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [dragTarget, setDragTarget] = useState<DocRole | null>(null);

  const noteInputRef = useRef<HTMLInputElement>(null);
  const examInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | null, role: DocRole) => {
    if (!files || files.length === 0) return;
    setError(null);
    setStatusMsg(null);
    setParsing(role);

    const parsed: UploadedDocument[] = [];
    const errors: string[] = [];

    for (const file of Array.from(files)) {
      try {
        const doc = await parseStudyFile(file, role);
        parsed.push(doc);
      } catch (err) {
        errors.push(
          `${file.name}: ${err instanceof Error ? err.message : 'Dosya okunamadı.'}`
        );
      }
    }

    if (parsed.length > 0) {
      if (role === 'note') {
        setNoteDocs((prev) => [...prev, ...parsed]);
        if (!title.trim()) {
          setTitle(parsed[0].name.replace(/\.(pdf|docx|txt|md)$/i, ''));
        }
      } else {
        setExamDocs((prev) => [...prev, ...parsed]);
      }
      setStatusMsg(
        `${parsed.length} dosya çevrim dışı olarak okundu ve analize hazır.`
      );
    }

    if (errors.length > 0) {
      setError(errors.join(' '));
    }

    setParsing(null);
  };

  const handleAddManual = () => {
    if (!manualRole) return;
    if (manualText.trim().split(/\s+/).length < 8) {
      setError('Lütfen en az birkaç cümlelik metin yapıştırın.');
      return;
    }
    const doc = createManualDocument(manualTitle, manualText, manualRole);
    if (manualRole === 'note') {
      setNoteDocs((prev) => [...prev, doc]);
      if (!title.trim()) setTitle(doc.name);
    } else {
      setExamDocs((prev) => [...prev, doc]);
    }
    setManualText('');
    setManualTitle('');
    setManualRole(null);
    setError(null);
    setStatusMsg('Yapıştırılan metin listeye eklendi.');
  };

  const handleAnalyzeAndSave = async () => {
    setError(null);
    setAnalyzing(true);

    try {
      await new Promise((r) => setTimeout(r, 40));

      if (mode === 'append') {
        const target = existingDecks.find((d) => d.id === targetDeckId);
        if (!target) {
          throw new Error('Güncellenecek ders seti bulunamadı.');
        }
        const combinedDocs = [...target.documents, ...noteDocs, ...examDocs];
        if (combinedDocs.length === target.documents.length) {
          throw new Error('Eklemek için en az bir dosya veya metin yükleyin.');
        }
        const result = analyzeStudyDocuments(combinedDocs);
        const updatedDeck: StudyDeck = {
          ...target,
          updatedAt: new Date().toISOString(),
          isSample: false,
          documents: combinedDocs,
          analysis: result.analysis,
          notes: result.notes,
          questions: result.questions,
          flashcards: result.flashcards,
        };
        await onSaveDeck(updatedDeck);
        onFinish(updatedDeck);
        return;
      }

      const allDocs = [...noteDocs, ...examDocs];
      if (allDocs.length === 0) {
        throw new Error('Lütfen en az bir ders notu (PDF, Word veya metin) ekleyin.');
      }

      const result = analyzeStudyDocuments(allDocs);
      const now = new Date().toISOString();
      const newDeck: StudyDeck = {
        id: `deck_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: title.trim() || 'Yeni Ders Seti',
        subject: subject.trim() || 'Genel',
        description: result.analysis.focusHint,
        createdAt: now,
        updatedAt: now,
        isSample: false,
        documents: allDocs,
        analysis: result.analysis,
        notes: result.notes,
        questions: result.questions,
        flashcards: result.flashcards,
        missedQuestionIds: [],
        attempts: [],
      };

      await onSaveDeck(newDeck);
      onFinish(newDeck);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analiz sırasında bir hata oluştu.');
    } finally {
      setAnalyzing(false);
    }
  };

  const totalPendingDocs = noteDocs.length + examDocs.length;

  return (
    <div className="space-y-6 pb-8 max-w-5xl mx-auto">
      <div className="space-y-2">
        <p className="text-xs font-semibold" style={{color: 'var(--accent)'}}>
          Cihaz içi çevrim dışı analiz
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight" style={{color: 'var(--ink)'}}>
          Ders Notu ve Çıkmış Soru Yükle
        </h1>
        <p className="text-sm sm:text-base max-w-2xl" style={{color: 'var(--ink-secondary)'}}>
          Dosyalarınız internete gönderilmez; tarayıcınız içinde okunur, çıkmış sorularla eşleştirilir ve şıklı sorulara dönüştürülür.
        </p>
      </div>

      {/* Mode segmented toggle */}
      {existingDecks.length > 0 ? (
        <div
          className="inline-flex p-1 rounded-xl gap-1"
          style={{backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--border-hairline)'}}
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'new'}
            onClick={() => setMode('new')}
            className="min-h-[40px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
            style={{
              backgroundColor: mode === 'new' ? 'var(--surface)' : 'transparent',
              color: mode === 'new' ? 'var(--ink)' : 'var(--ink-secondary)',
            }}
          >
            Yeni Ders Seti Oluştur
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'append'}
            onClick={() => setMode('append')}
            className="min-h-[40px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
            style={{
              backgroundColor: mode === 'append' ? 'var(--surface)' : 'transparent',
              color: mode === 'append' ? 'var(--ink)' : 'var(--ink-secondary)',
            }}
          >
            Mevcut Sete Dosya Ekle
          </button>
        </div>
      ) : null}

      {/* Deck info inputs */}
      <div className="surface-card rounded-2xl p-5 sm:p-6">
        {mode === 'new' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold" style={{color: 'var(--ink-secondary)'}}>
                Ders Seti Adı
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: Anayasa Hukuku Vize"
                className="w-full min-h-[44px] px-3.5 rounded-xl text-sm outline-none focus-visible:ring-2"
                style={{
                  backgroundColor: 'var(--surface-subtle)',
                  color: 'var(--ink)',
                  border: '1px solid var(--border-hairline)',
                }}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold" style={{color: 'var(--ink-secondary)'}}>
                Ders / Kategori
              </span>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Örn: Hukuk, Biyoloji, Tarih, KPSS"
                className="w-full min-h-[44px] px-3.5 rounded-xl text-sm outline-none focus-visible:ring-2"
                style={{
                  backgroundColor: 'var(--surface-subtle)',
                  color: 'var(--ink)',
                  border: '1px solid var(--border-hairline)',
                }}
              />
            </label>
          </div>
        ) : (
          <label className="block space-y-1.5 max-w-md">
            <span className="text-xs font-semibold" style={{color: 'var(--ink-secondary)'}}>
              Güncellenecek Ders Seti
            </span>
            <select
              value={targetDeckId}
              onChange={(e) => setTargetDeckId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl text-sm outline-none"
              style={{
                backgroundColor: 'var(--surface-subtle)',
                color: 'var(--ink)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              {existingDecks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.documents.length} mevcut dosya)
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Dual Dropzones */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* 1. Lecture Notes */}
        <section className="surface-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold" style={{color: 'var(--accent)'}}>
              1. Adım · Zorunlu
            </p>
            <h2 className="font-display text-xl font-bold" style={{color: 'var(--ink)'}}>
              Ders Notlarınız
            </h2>
            <p className="text-xs leading-relaxed" style={{color: 'var(--ink-secondary)'}}>
              PDF, Word (.docx) veya TXT biçimindeki özet ve slayt metinlerinizi yükleyin.
            </p>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragTarget('note');
            }}
            onDragLeave={() => setDragTarget(null)}
            onDrop={(e) => {
              e.preventDefault();
              setDragTarget(null);
              void handleFiles(e.dataTransfer.files, 'note');
            }}
            className="rounded-xl p-6 text-center transition-colors border-2 border-dashed flex flex-col items-center gap-3"
            style={{
              backgroundColor: dragTarget === 'note' ? 'var(--accent-soft)' : 'var(--surface-subtle)',
              borderColor: dragTarget === 'note' ? 'var(--accent)' : 'var(--border-hairline)',
            }}
          >
            <input
              ref={noteInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleFiles(e.target.files, 'note');
                e.target.value = '';
              }}
            />
            {parsing === 'note' ? (
              <Loader2 className="w-7 h-7 animate-spin" style={{color: 'var(--accent)'}} />
            ) : (
              <FileUp className="w-7 h-7" style={{color: 'var(--accent)'}} aria-hidden="true" />
            )}
            <p className="text-sm font-medium" style={{color: 'var(--ink)'}}>
              {parsing === 'note'
                ? 'Dosya çevrim dışı okunuyor...'
                : 'Dosyaları buraya bırakın veya seçin'}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => noteInputRef.current?.click()}
                className="btn-primary min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
              >
                PDF / Word Seç
              </button>
              <button
                type="button"
                onClick={() => setManualRole('note')}
                className="btn-secondary min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                Metin Yapıştır
              </button>
            </div>
          </div>

          {noteDocs.length > 0 ? (
            <ul className="divide-y" style={{borderColor: 'var(--border-hairline)'}}>
              {noteDocs.map((doc) => (
                <li
                  key={doc.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                  style={{borderColor: 'var(--border-hairline)'}}
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <FileText className="w-4 h-4 shrink-0" style={{color: 'var(--accent)'}} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate" style={{color: 'var(--ink)'}}>
                        {doc.name}
                      </p>
                      <p className="text-xs font-mono-num" style={{color: 'var(--ink-muted)'}}>
                        {doc.wordCount} kelime · {doc.pageCount} sayfa · {formatFileSize(doc.sizeBytes)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNoteDocs((prev) => prev.filter((d) => d.id !== doc.id))}
                    className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center hover:opacity-75"
                    style={{color: 'var(--danger)'}}
                    aria-label={`${doc.name} dosyasını kaldır`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        {/* 2. Past Exams */}
        <section className="surface-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold" style={{color: 'var(--warm-accent)'}}>
              2. Adım · Çıkmış soru kıstası
            </p>
            <h2 className="font-display text-xl font-bold" style={{color: 'var(--ink)'}}>
              Önceki Çıkmış Sorular
            </h2>
            <p className="text-xs leading-relaxed" style={{color: 'var(--ink-secondary)'}}>
              Önceki sınavları yüklerseniz sistem hangi konuların tekrar sorulabileceğini tespit edip önceliklendirir.
            </p>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragTarget('exam');
            }}
            onDragLeave={() => setDragTarget(null)}
            onDrop={(e) => {
              e.preventDefault();
              setDragTarget(null);
              void handleFiles(e.dataTransfer.files, 'exam');
            }}
            className="rounded-xl p-6 text-center transition-colors border-2 border-dashed flex flex-col items-center gap-3"
            style={{
              backgroundColor: dragTarget === 'exam' ? 'var(--warm-soft)' : 'var(--surface-subtle)',
              borderColor: dragTarget === 'exam' ? 'var(--warm-accent)' : 'var(--border-hairline)',
            }}
          >
            <input
              ref={examInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleFiles(e.target.files, 'exam');
                e.target.value = '';
              }}
            />
            {parsing === 'exam' ? (
              <Loader2 className="w-7 h-7 animate-spin" style={{color: 'var(--warm-accent)'}} />
            ) : (
              <FileUp className="w-7 h-7" style={{color: 'var(--warm-accent)'}} aria-hidden="true" />
            )}
            <p className="text-sm font-medium" style={{color: 'var(--ink)'}}>
              {parsing === 'exam'
                ? 'Soru kalıpları okunuyor...'
                : 'Çıkmış sınav PDF veya Word dosyasını bırakın'}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => examInputRef.current?.click()}
                className="btn-secondary min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
              >
                Sınav Dosyası Seç
              </button>
              <button
                type="button"
                onClick={() => setManualRole('exam')}
                className="btn-secondary min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                Soruları Yapıştır
              </button>
            </div>
          </div>

          {examDocs.length > 0 ? (
            <ul className="divide-y" style={{borderColor: 'var(--border-hairline)'}}>
              {examDocs.map((doc) => (
                <li
                  key={doc.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                  style={{borderColor: 'var(--border-hairline)'}}
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <FileText className="w-4 h-4 shrink-0" style={{color: 'var(--warm-accent)'}} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate" style={{color: 'var(--ink)'}}>
                        {doc.name}
                      </p>
                      <p className="text-xs font-mono-num" style={{color: 'var(--ink-muted)'}}>
                        {doc.wordCount} kelime · {doc.pageCount} sayfa · {formatFileSize(doc.sizeBytes)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExamDocs((prev) => prev.filter((d) => d.id !== doc.id))}
                    className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center hover:opacity-75"
                    style={{color: 'var(--danger)'}}
                    aria-label={`${doc.name} dosyasını kaldır`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      </div>

      {/* Inline manual paste editor */}
      {manualRole ? (
        <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold" style={{color: 'var(--ink)'}}>
              {manualRole === 'exam' ? 'Çıkmış Soruları Yapıştır' : 'Ders Notu Metni Yapıştır'}
            </h3>
            <button
              type="button"
              onClick={() => setManualRole(null)}
              className="text-xs font-semibold hover:underline min-h-[36px] px-2"
              style={{color: 'var(--ink-muted)'}}
            >
              Vazgeç
            </button>
          </div>
          <input
            type="text"
            value={manualTitle}
            onChange={(e) => setManualTitle(e.target.value)}
            placeholder={
              manualRole === 'exam' ? 'Örn: 2024 Vize Soruları' : 'Örn: 3. Hafta Notları'
            }
            className="w-full min-h-[42px] px-3.5 rounded-xl text-sm outline-none"
            style={{
              backgroundColor: 'var(--surface-subtle)',
              color: 'var(--ink)',
              border: '1px solid var(--border-hairline)',
            }}
          />
          <textarea
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            rows={7}
            placeholder={
              manualRole === 'exam'
                ? 'Soruları alt alta yapıştırın. A) B) C) D) ve "Cevap: B" satırları varsa testlere doğrudan eklenir.'
                : 'Ders notunuzun metnini buraya yapıştırın...'
            }
            className="w-full p-3.5 rounded-xl text-sm outline-none resize-y"
            style={{
              backgroundColor: 'var(--surface-subtle)',
              color: 'var(--ink)',
              border: '1px solid var(--border-hairline)',
            }}
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleAddManual}
              className="btn-primary min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              Metni Ekle
            </button>
          </div>
        </section>
      ) : null}

      {/* Feedback messages */}
      {error ? (
        <div
          className="rounded-xl p-4 flex items-start gap-3 text-sm"
          style={{backgroundColor: 'var(--danger-soft)', color: 'var(--danger)'}}
          role="alert"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {statusMsg && !error ? (
        <div
          className="rounded-xl p-4 flex items-start gap-3 text-sm"
          style={{backgroundColor: 'var(--success-soft)', color: 'var(--success)'}}
          role="status"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      ) : null}

      {/* Action footer */}
      <div className="surface-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-sm" style={{color: 'var(--ink-secondary)'}}>
          <span className="font-mono-num font-semibold" style={{color: 'var(--ink)'}}>
            {noteDocs.length} ders notu
          </span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span className="font-mono-num font-semibold" style={{color: 'var(--ink)'}}>
            {examDocs.length} çıkmış soru dosyası
          </span>
        </div>
        <button
          type="button"
          onClick={() => void handleAnalyzeAndSave()}
          disabled={totalPendingDocs === 0 || analyzing}
          className="btn-primary min-h-[48px] px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
        >
          {analyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Analiz Ediliyor...
            </>
          ) : mode === 'append' ? (
            'Ekleyip Yeniden Analiz Et'
          ) : (
            'Analiz Et ve Soruları Üret'
          )}
        </button>
      </div>
    </div>
  );
}
