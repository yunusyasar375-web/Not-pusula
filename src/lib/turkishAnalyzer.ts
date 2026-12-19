import type {
  ExamAnalysisSummary,
  FlashcardItem,
  KeywordWeight,
  PatternKey,
  PatternWeight,
  PriorityLevel,
  QuestionType,
  QuizQuestion,
  StudyNoteCard,
  UploadedDocument,
} from '../types/study';

const STOP_WORDS = new Set([
  've', 'ile', 'veya', 'ya', 'da', 'de', 'ki', 'mi', 'mı', 'mu', 'mü',
  'bir', 'bu', 'şu', 'o', 'her', 'bazı', 'tüm', 'bütün', 'hiç', 'çok',
  'az', 'daha', 'en', 'gibi', 'kadar', 'için', 'göre', 'karşı', 'doğru',
  'sonra', 'önce', 'üzere', 'olarak', 'olan', 'olup', 'olduğu', 'olduğunu',
  'olur', 'olmuş', 'olmuştur', 'olabilir', 'olanlar', 'olmayan', 'edilir',
  'edilen', 'etmek', 'eder', 'eden', 'yapılır', 'yapılan', 'yapar', 'ise',
  'ama', 'fakat', 'ancak', 'lakin', 'çünkü', 'dolayı', 'buna', 'bunun',
  'bunda', 'bunlar', 'şunlar', 'onlar', 'kendi', 'kendisi', 'hem', 'ne',
  'nasıl', 'neden', 'niçin', 'hangi', 'hangisi', 'hangileri', 'hangisidir',
  'aşağıdakilerden', 'aşağıdaki', 'yukarıdaki', 'yukarıda', 'verilen',
  'verilmiştir', 'gösterir', 'gösterilmiştir', 'söylenebilir', 'söylenemez',
  'yanlıştır', 'doğrudur', 'değildir', 'vardır', 'yoktur', 'bulunur',
  'bulunan', 'bulunmaktadır', 'yer', 'alır', 'alan', 'sahip', 'sahiptir',
  'yani', 'örneğin', 'örnek', 'mesela', 'özellikle', 'genellikle', 'sadece',
  'yalnız', 'yalnızca', 'kısaca', 'böylece', 'ayrıca', 'aynı', 'farklı',
  'büyük', 'küçük', 'ilk', 'son', 'yeni', 'eski', 'türlü', 'şekilde',
  'bölüm', 'konu', 'soru', 'cevap', 'madde', 'not', 'sayfa', 'ders',
  'şeklinde', 'üzerinde', 'üzerinden', 'altında', 'arasında', 'içinde',
  'dışında', 'boyunca', 'sırasında', 'sonucunda', 'durumda', 'durum',
  'halde', 'kadar', 'artık', 'henüz', 'bile', 'zaten', 'hemen', 'hatta',
  'yine', 'tekrar', 'diğer', 'başka', 'kimi', 'hepsi', 'hiçbir', 'birçok',
  'birkaç', 'biri', 'birisi', 'bazıları', 'olmak', 'etmiştir', 'yapmıştır',
  'verir', 'gelir', 'gider', 'geçer', 'sağlar', 'sağlayan', 'oluşur',
  'oluşan', 'oluşturur', 'denir', 'olarak', 'kabul', 'ifade', 'bahsedilir',
  'yukarıdakilerden', 'biridir', 'birini', 'şıkları', 'seçenek', 'seçeneklerden',
]);

const PATTERN_LABELS: Record<PatternKey, string> = {
  tanim: 'Tanım ve Kavram',
  neden_sonuc: 'Neden – Sonuç',
  tarih_sayi: 'Tarih ve Sayı',
  olumsuz: 'İstisna / Olumsuz Kök',
  siniflama: 'Özellik ve Türler',
  kisi_kurum: 'Kişi, Kurum ve Yer',
  karsilastirma: 'Karşılaştırma / Fark',
};

const PATTERN_REGEXES: Record<PatternKey, RegExp[]> = {
  tanim: [
    /\bnedir\b/i,
    /\btanım(ı|lanır|lanmaktadır|layınız|ına)\b/i,
    /\bdenir\b/i,
    /\badlandırılır\b/i,
    /\bifadeyi?\s+karşılar\b/i,
    /\bne\s+ad\s+verilir\b/i,
    /\bkavram(ı|ıdır|ına)\b/i,
    /\banlam(ı|ına\s+gelir)\b/i,
  ],
  neden_sonuc: [
    /\bneden(i|leri|iyle| olmuştur)\b/i,
    /\bsonuc(u|unda|ları)\b/i,
    /\bamac(ı|ıyla|ı\s+nedir)\b/i,
    /\bsebeb(i|iyle)\b/i,
    /\betkisi\b/i,
    /\byol\s+açar\b/i,
    /\bsağlar\b/i,
    /\bgerekçe(si|siyle)\b/i,
    /\bdoğurur\b/i,
  ],
  tarih_sayi: [
    /\b(1\d{3}|20\d{2})\b/,
    /\bkaç(ında|\s+yılında|\s+tane|\s+adet|\s+gr|\s+ml|\s+km)?\b/i,
    /\bhangi\s+yıl(da)?\b/i,
    /%\s*\d+|\d+\s*%/,
    /\b\d+[.,]?\d*\s*(yıl|yüzyıl|ay|gün|kişi|adet|madde|atp|derece|mm|cm|m|kg|km|kat|oran)\b/i,
  ],
  olumsuz: [
    /\bdeğildir\b/i,
    /\byanlıştır\b/i,
    /\bsöylenemez\b/i,
    /\bbeklenmez\b/i,
    /\byer\s+almaz\b/i,
    /\bulaşılamaz\b/i,
    /\bgörülmez\b/i,
    /\byoktur\b/i,
    /\bhariç\b/i,
  ],
  siniflama: [
    /\bözellik(leri|lerinden|i)\b/i,
    /\btür(ü|leri|lerinden)\b/i,
    /\bçeşit(leri|lerinden)\b/i,
    /\başamalar(ı|ından)\b/i,
    /\bevrele(r|ri|rinden)\b/i,
    /\bsınıflandır/i,
    /\bgrub(u|una|ları)\b/i,
    /\bunsurlar(ı|ından)\b/i,
    /\bşartlar(ı|ından)\b/i,
  ],
  kisi_kurum: [
    /\bkim(dir|\s+tarafından)?\b/i,
    /\btarafından\b/i,
    /\bkurul(du|muştur|uşu)\b/i,
    /\bkomutan(ı)?\b/i,
    /\byazar(ı)?\b/i,
    /\bbilim\s+insan(ı)?\b/i,
    /\bkongre(si)?\b/i,
    /\bantlaşma(sı)?\b/i,
    /\bmeclis(i)?\b/i,
    /\banayasa(sı)?\b/i,
  ],
  karsilastirma: [
    /\bfark(ı|ları|lıdır)\b/i,
    /\bkarşılaştır/i,
    /\bbenzer(lik|likleri)\b/i,
    /\baksine\b/i,
    /\boyasa\b|\boysa\b/i,
    /\bbuna\s+karşılık\b/i,
    /\bortak\s+özellik/i,
    /\bhem\b.+\bhem\b/i,
  ],
};

const TR_SUFFIXES = [
  'larından', 'lerinden', 'larındaki', 'lerindeki',
  'larıyla', 'leriyle', 'larında', 'lerinde',
  'larını', 'lerini', 'larına', 'lerine',
  'lıktan', 'likten', 'luktan', 'lükten',
  'sızlık', 'sizlik', 'suzluk', 'süzlük',
  'laşma', 'leşme', 'maktadır', 'mektedir',
  'ılması', 'ilmesi', 'ulması', 'ülmesi',
  'ması', 'mesi', 'ları', 'leri', 'ımız', 'imiz',
  'unuz', 'ünüz', 'ında', 'inde', 'unda', 'ünde',
  'ından', 'inden', 'undan', 'ünden',
  'arak', 'erek', 'dığı', 'diği', 'duğu', 'düğü',
  'tığı', 'tiği', 'tuğu', 'tüğü',
  'dır', 'dir', 'dur', 'dür', 'tır', 'tir', 'tur', 'tür',
  'dan', 'den', 'tan', 'ten', 'nda', 'nde',
  'lar', 'ler', 'lık', 'lik', 'luk', 'lük',
  'sız', 'siz', 'suz', 'süz', 'sal', 'sel',
  'yla', 'yle', 'nın', 'nin', 'nun', 'nün',
  'ına', 'ine', 'una', 'üne', 'ını', 'ini', 'unu', 'ünü',
  'da', 'de', 'ta', 'te', 'ya', 'ye', 'la', 'le',
  'ın', 'in', 'un', 'ün', 'ı', 'i', 'u', 'ü', 'a', 'e',
];

function trLower(input: string): string {
  return input.toLocaleLowerCase('tr-TR');
}

function trUpperFirst(input: string): string {
  if (!input) return '';
  return input.charAt(0).toLocaleUpperCase('tr-TR') + input.slice(1);
}

function cleanWord(raw: string): string {
  return raw
    .replace(/['’`´].*$/, '')
    .replace(/^[^a-zA-ZçğıöşüÇĞİÖŞÜ0-9]+/, '')
    .replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ0-9]+$/, '');
}

function stemTurkish(word: string): string {
  let w = trLower(cleanWord(word));
  if (w.length <= 4) return w;
  for (let pass = 0; pass < 2; pass += 1) {
    let changed = false;
    for (const suffix of TR_SUFFIXES) {
      if (w.endsWith(suffix) && w.length - suffix.length >= 4) {
        w = w.slice(0, -suffix.length);
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }
  return w;
}

function tokenizeTurkish(text: string): {display: string; stem: string; isNumber: boolean}[] {
  const rawTokens = text.split(/\s+/);
  const tokens: {display: string; stem: string; isNumber: boolean}[] = [];

  for (const raw of rawTokens) {
    const cleaned = cleanWord(raw);
    if (!cleaned) continue;
    const isNumber = /^\d+$/.test(cleaned);
    if (!isNumber && cleaned.length < 3) continue;
    const lower = trLower(cleaned);
    if (STOP_WORDS.has(lower)) continue;
    const stem = isNumber ? lower : stemTurkish(cleaned);
    if (stem.length < 3 && !isNumber) continue;
    if (STOP_WORDS.has(stem)) continue;
    tokens.push({display: cleaned, stem, isNumber});
  }

  return tokens;
}

function splitIntoSentences(text: string): string[] {
  // Normalize line breaks into sentence boundaries where appropriate
  const normalized = text
    .replace(/([•●▪◦▪–—])\s*/g, '. ')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const rawParts = normalized.split(/(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ0-9])/);
  const results: string[] = [];

  for (const part of rawParts) {
    const cleaned = part.replace(/^\d+[\.)]\s*/, '').trim();
    if (cleaned.length < 28 || cleaned.length > 360) continue;
    const wordCount = cleaned.split(/\s+/).length;
    if (wordCount < 5 || wordCount > 52) continue;
    results.push(cleaned.endsWith('.') || cleaned.endsWith('?') || cleaned.endsWith('!') ? cleaned : `${cleaned}.`);
  }

  return results;
}

function detectPatterns(text: string): PatternKey[] {
  const found: PatternKey[] = [];
  (Object.keys(PATTERN_REGEXES) as PatternKey[]).forEach((key) => {
    const matched = PATTERN_REGEXES[key].some((rx) => rx.test(text));
    if (matched) found.push(key);
  });
  return found;
}

function seededShuffle<T>(items: T[], seedInput: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedInput.length; i += 1) {
    seed = (seed * 31 + seedInput.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

interface ParsedPastMcq {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  sourceDocName: string;
  hasExplicitAnswer: boolean;
}

function extractPastExamMcqs(examDocs: UploadedDocument[]): ParsedPastMcq[] {
  const parsed: ParsedPastMcq[] = [];
  const letterMap: Record<string, number> = {A: 0, B: 1, C: 2, D: 3};

  for (const doc of examDocs) {
    const text = doc.rawText.replace(/\r/g, '');
    // Match blocks containing A) ... B) ... C) ... D) ...
    const blockRegex =
      /(?:^|\n)\s*(?:\d+\s*[\.)]\s*)?([\s\S]{15,380}?)\n\s*A[\)\.]\s*([^\n]{2,160})\n\s*B[\)\.]\s*([^\n]{2,160})\n\s*C[\)\.]\s*([^\n]{2,160})\n\s*D[\)\.]\s*([^\n]{2,160})(?:\n\s*E[\)\.]\s*([^\n]{2,160}))?(?:\n\s*(?:Cevap|Doğru\s*Cevap|Yanıt)\s*[:\-]?\s*([A-E]))?/gi;

    let match: RegExpExecArray | null;
    while ((match = blockRegex.exec(text)) !== null) {
      const prompt = match[1].replace(/\n+/g, ' ').replace(/\s{2,}/g, ' ').trim();
      const optA = match[2].trim();
      const optB = match[3].trim();
      const optC = match[4].trim();
      const optD = match[5].trim();
      const ansLetter = match[7]?.toUpperCase();
      if (!prompt || prompt.length < 15) continue;
      if (!optA || !optB || !optC || !optD) continue;
      if (ansLetter && ansLetter in letterMap) {
        parsed.push({
          prompt,
          options: [optA, optB, optC, optD],
          correctIndex: letterMap[ansLetter],
          sourceDocName: doc.name,
          hasExplicitAnswer: true,
        });
      }
    }
  }

  return parsed.slice(0, 12);
}

function estimateExamQuestionCount(examDocs: UploadedDocument[]): number {
  let count = 0;
  for (const doc of examDocs) {
    const numbered = doc.rawText.match(/(?:^|\n)\s*\d{1,3}\s*[\.)]\s+/g);
    const qMarks = doc.rawText.match(/\?/g);
    count += Math.max(numbered ? numbered.length : 0, qMarks ? qMarks.length : 0, 1);
  }
  return count;
}

function extractDefinitionPair(sentence: string): {term: string; definition: string} | null {
  // Pattern 1: "X, ... olarak tanımlanır / adlandırılır / denir."
  const p1 = sentence.match(/^([A-ZÇĞİÖŞÜa-zçğıöşü0-9\s\-]{3,42}),\s+(.{22,180}?)(?:olarak\s+(?:tanımlanır|adlandırılır|bilinir|kabul\s+edilir)|denir|adı\s+verilir)\.?$/i);
  if (p1) {
    return {term: p1[1].trim(), definition: p1[2].trim()};
  }

  // Pattern 2: "X: explanation..."
  const p2 = sentence.match(/^([A-ZÇĞİÖŞÜ][^:]{2,36}):\s+(.{24,200})\.?$/);
  if (p2) {
    const term = p2[1].trim();
    if (term.split(/\s+/).length <= 5) {
      return {term, definition: p2[2].trim().replace(/\.$/, '')};
    }
  }

  // Pattern 3: "... (yapıya/kavrama/olaya) X denir."
  const p3 = sentence.match(/^(.{25,180}?)\s+([A-ZÇĞİÖŞÜa-zçğıöşü][a-zçğıöşüA-ZÇĞİÖŞÜ\-]{3,28})\s+(?:denir|adlandırılır|adı\s+verilir)\.?$/);
  if (p3) {
    const term = p3[2].trim();
    if (!STOP_WORDS.has(trLower(term))) {
      return {term, definition: p3[1].trim()};
    }
  }

  // Pattern 4: "X ... sağlayan/üreten/gerçekleştiren ... dir/dır/tur/tür."
  const p4 = sentence.match(/^([A-ZÇĞİÖŞÜ][a-zçğıöşüA-ZÇĞİÖŞÜ\s\-]{2,30})\s+(?:bir|en\s+\w+)\s+(.{18,160}?(?:dır|dir|dur|dür|tır|tir|tur|tür))\.?$/);
  if (p4) {
    const term = p4[1].trim();
    if (term.split(/\s+/).length <= 4 && !STOP_WORDS.has(trLower(term))) {
      return {term, definition: `bir ${p4[2].trim()}`};
    }
  }

  return null;
}

function buildNumericDistractors(target: string, seed: string): string[] {
  const numMatch = target.match(/\d+/);
  if (!numMatch) return [];
  const val = parseInt(numMatch[0], 10);
  const isYear = val >= 1000 && val <= 2035 && !target.includes('%');
  const isPercent = target.includes('%');

  const candidates: number[] = [];
  const offsets = isYear
    ? [-12, -5, -2, -1, 1, 2, 4, 6, 10, 15]
    : isPercent
      ? [-20, -15, -10, -5, 5, 10, 15, 20, 25]
      : [-val >= -2 ? 1 : -2, -1, 1, 2, 3, 4, 5, 8];

  for (const off of offsets) {
    const cand = val + off;
    if (cand <= 0) continue;
    if (isPercent && cand > 100) continue;
    if (isYear && (cand < 1000 || cand > 2030)) continue;
    if (cand !== val && !candidates.includes(cand)) {
      candidates.push(cand);
    }
  }

  const picked = seededShuffle(candidates, seed).slice(0, 3);
  return picked.map((n) => target.replace(String(val), String(n)));
}

function getPriorityFromScore(score: number, hasPastExams: boolean): PriorityLevel {
  if (hasPastExams) {
    if (score >= 76) return 'cok_yuksek';
    if (score >= 54) return 'yuksek';
    if (score >= 34) return 'orta';
    return 'destekleyici';
  }
  if (score >= 68) return 'cok_yuksek';
  if (score >= 48) return 'yuksek';
  if (score >= 30) return 'orta';
  return 'destekleyici';
}

function suggestQuestionStyle(patterns: PatternKey[]): string {
  if (patterns.includes('tarih_sayi')) return 'Tarih / Sayı eşleştirme sorusu';
  if (patterns.includes('tanim')) return 'Tanım → Kavram sorusu';
  if (patterns.includes('karsilastirma')) return 'Karşılaştırma / Fark sorusu';
  if (patterns.includes('neden_sonuc')) return 'Neden – Sonuç çıkarım sorusu';
  if (patterns.includes('olumsuz')) return '“Hangisi söylenemez / değildir?” sorusu';
  if (patterns.includes('kisi_kurum')) return 'Kişi / Kurum / Eser eşleştirme sorusu';
  if (patterns.includes('siniflama')) return 'Özellik ve aşama sıralama sorusu';
  return 'Ana kavram ve boşluk tamamlama sorusu';
}

interface ScoredSentence {
  text: string;
  sourceDocName: string;
  score: number;
  patterns: PatternKey[];
  matchedKeywords: string[];
  tokens: {display: string; stem: string; isNumber: boolean}[];
  definitionPair: {term: string; definition: string} | null;
}

export function analyzeStudyDocuments(documents: UploadedDocument[]): {
  analysis: ExamAnalysisSummary;
  notes: StudyNoteCard[];
  questions: QuizQuestion[];
  flashcards: FlashcardItem[];
} {
  const noteDocs = documents.filter((d) => d.role === 'note');
  const examDocs = documents.filter((d) => d.role === 'exam');
  const hasPastExams = examDocs.length > 0;

  // Build keyword frequency maps for notes and past exams
  const examStemFreq = new Map<string, {count: number; label: string}>();
  const noteStemFreq = new Map<string, {count: number; label: string}>();
  const examPatternCounts: Record<PatternKey, number> = {
    tanim: 0,
    neden_sonuc: 0,
    tarih_sayi: 0,
    olumsuz: 0,
    siniflama: 0,
    kisi_kurum: 0,
    karsilastirma: 0,
  };

  for (const doc of examDocs) {
    const tokens = tokenizeTurkish(doc.rawText);
    for (const tok of tokens) {
      if (tok.isNumber && tok.display.length < 2) continue;
      const existing = examStemFreq.get(tok.stem);
      if (existing) {
        existing.count += 1;
      } else {
        examStemFreq.set(tok.stem, {count: 1, label: tok.display});
      }
    }
    const examSentences = splitIntoSentences(doc.rawText);
    for (const s of examSentences) {
      for (const p of detectPatterns(s)) {
        examPatternCounts[p] += 1;
      }
    }
  }

  const allNoteSentences: {text: string; sourceDocName: string}[] = [];
  const sourceDocsForNotes = noteDocs.length > 0 ? noteDocs : examDocs;

  for (const doc of sourceDocsForNotes) {
    const tokens = tokenizeTurkish(doc.rawText);
    for (const tok of tokens) {
      if (tok.isNumber && tok.display.length < 2) continue;
      const existing = noteStemFreq.get(tok.stem);
      if (existing) {
        existing.count += 1;
      } else {
        noteStemFreq.set(tok.stem, {count: 1, label: tok.display});
      }
    }
    const sentences = splitIntoSentences(doc.rawText);
    for (const s of sentences) {
      allNoteSentences.push({text: s, sourceDocName: doc.name});
    }
  }

  // Fallback pattern counts if no past exam was uploaded
  if (!hasPastExams) {
    for (const s of allNoteSentences) {
      for (const p of detectPatterns(s.text)) {
        examPatternCounts[p] += 1;
      }
    }
  }

  const totalPatternHits = Object.values(examPatternCounts).reduce((a, b) => a + b, 0) || 1;
  const patterns: PatternWeight[] = (Object.keys(examPatternCounts) as PatternKey[])
    .map((key) => ({
      key,
      label: PATTERN_LABELS[key],
      count: examPatternCounts[key],
      share: Math.round((examPatternCounts[key] / totalPatternHits) * 100),
    }))
    .sort((a, b) => b.count - a.count);

  const dominantPatternKeys = new Set(patterns.slice(0, 3).filter((p) => p.count > 0).map((p) => p.key));

  // Combined keyword priority table
  const allStems = new Set([...noteStemFreq.keys(), ...examStemFreq.keys()]);
  const topKeywords: KeywordWeight[] = [];

  for (const stem of allStems) {
    const noteEntry = noteStemFreq.get(stem);
    const examEntry = examStemFreq.get(stem);
    const noteCount = noteEntry?.count || 0;
    const examCount = examEntry?.count || 0;
    if (noteCount === 0 && examCount === 0) continue;
    const label = noteEntry?.label || examEntry?.label || stem;
    const combinedScore = hasPastExams
      ? examCount * 14 + (examCount > 0 && noteCount > 0 ? 18 : 0) + Math.min(noteCount, 8) * 3
      : Math.min(noteCount, 12) * 8;
    topKeywords.push({
      stem,
      label: trUpperFirst(label),
      examCount,
      noteCount,
      combinedScore,
    });
  }

  topKeywords.sort((a, b) => b.combinedScore - a.combinedScore);
  const finalKeywords = topKeywords.slice(0, 16);
  const topNoteTermPool = Array.from(
    new Map(
      topKeywords
        .filter((k) => k.noteCount >= 1 && k.label.length >= 4 && !/^\d+$/.test(k.label))
        .map((k) => [trLower(k.label), k.label])
    ).values()
  ).slice(0, 48);

  // Score every sentence
  const seenTexts = new Set<string>();
  const scoredSentences: ScoredSentence[] = [];

  for (const item of allNoteSentences) {
    const normKey = trLower(item.text).slice(0, 72);
    if (seenTexts.has(normKey)) continue;
    seenTexts.add(normKey);

    const tokens = tokenizeTurkish(item.text);
    const uniqueStems = Array.from(new Set(tokens.map((t) => t.stem)));
    const detectedPatterns = detectPatterns(item.text);
    const definitionPair = extractDefinitionPair(item.text);

    const matchedKeywords: string[] = [];
    let examOverlapScore = 0;

    if (hasPastExams) {
      for (const stem of uniqueStems) {
        const examHit = examStemFreq.get(stem);
        if (examHit) {
          examOverlapScore += Math.min(examHit.count, 4) * 10;
          const display = tokens.find((t) => t.stem === stem)?.display || examHit.label;
          if (!matchedKeywords.includes(trUpperFirst(display))) {
            matchedKeywords.push(trUpperFirst(display));
          }
        }
      }
    } else {
      for (const stem of uniqueStems) {
        const freq = noteStemFreq.get(stem)?.count || 0;
        if (freq >= 2) {
          examOverlapScore += Math.min(freq, 5) * 4.5;
          const display = tokens.find((t) => t.stem === stem)?.display || stem;
          if (!matchedKeywords.includes(trUpperFirst(display))) {
            matchedKeywords.push(trUpperFirst(display));
          }
        }
      }
    }

    let styleBonus = 0;
    for (const p of detectedPatterns) {
      styleBonus += dominantPatternKeys.has(p) ? 14 : 6;
    }
    if (definitionPair) styleBonus += 16;
    if (/\b(1\d{3}|20\d{2})\b|%\s*\d+|\d+\s*%/.test(item.text)) styleBonus += 12;

    const rawScore = Math.min(98, Math.round(18 + Math.min(examOverlapScore, 52) + Math.min(styleBonus, 34)));

    scoredSentences.push({
      text: item.text,
      sourceDocName: item.sourceDocName,
      score: rawScore,
      patterns: detectedPatterns,
      matchedKeywords: matchedKeywords.slice(0, 4),
      tokens,
      definitionPair,
    });
  }

  scoredSentences.sort((a, b) => b.score - a.score);

  // Build Bite-sized Study Notes (Küçük Çalışma Notları)
  const notes: StudyNoteCard[] = scoredSentences.slice(0, 22).map((s, idx) => {
    const priority = getPriorityFromScore(s.score, hasPastExams);
    const mainPattern: PatternKey = s.patterns[0] || (s.definitionPair ? 'tanim' : 'siniflama');
    const titleCandidate =
      s.definitionPair?.term ||
      s.matchedKeywords.slice(0, 2).join(' ve ') ||
      s.tokens.slice(0, 3).map((t) => trUpperFirst(t.display)).join(' ') ||
      `Odak Noktası ${idx + 1}`;

    const reason = hasPastExams
      ? s.matchedKeywords.length > 0
        ? `Yüklediğiniz çıkmış sorularda geçen ${s.matchedKeywords.slice(0, 3).map((k) => `“${k}”`).join(', ')} kavramlarıyla doğrudan örtüşüyor.`
        : `Çıkmış sorularda ağırlıklı görülen ${PATTERN_LABELS[mainPattern]} yapısına benzediği için soru adayı.`
      : s.definitionPair
        ? `Açık bir tanım ifadesi içeriyor; sınavlarda doğrudan kavram veya boşluk sorusu olarak sık tercih edilir.`
        : `Notlarda sık tekrarlanan kavramları ve bilgi yoğunluğunu barındırıyor.`;

    const conciseSummary =
      s.text.length > 140 ? `${s.text.slice(0, 137).replace(/\s+\S*$/, '')}...` : s.text;

    return {
      id: `note_${Date.now()}_${idx}`,
      title: trUpperFirst(titleCandidate).slice(0, 64),
      summary: conciseSummary,
      excerpt: s.text,
      sourceDocName: s.sourceDocName,
      priority,
      score: s.score,
      reason,
      suggestedQuestionStyle: suggestQuestionStyle(s.patterns),
      matchedKeywords: s.matchedKeywords,
      patternTag: mainPattern,
      learned: false,
      bookmarked: priority === 'cok_yuksek' && idx < 3,
    };
  });

  // Collect term pool for definitions
  const definitionPool = scoredSentences
    .map((s) => s.definitionPair?.term)
    .filter((t): t is string => Boolean(t && t.length >= 3 && t.length <= 36));

  // Build Multiple-Choice Questions (Şıklı Çalışma Soruları)
  const questions: QuizQuestion[] = [];
  const usedPromptFingerprints = new Set<string>();

  // 1. Add real MCQs detected in uploaded past exams first
  const pastMcqs = extractPastExamMcqs(examDocs);
  for (let i = 0; i < pastMcqs.length; i += 1) {
    const pq = pastMcqs[i];
    const fp = trLower(pq.prompt).slice(0, 48);
    if (usedPromptFingerprints.has(fp)) continue;
    usedPromptFingerprints.add(fp);

    questions.push({
      id: `q_past_${Date.now()}_${i}`,
      prompt: pq.prompt,
      options: pq.options,
      correctIndex: pq.correctIndex,
      explanation: `Bu soru yüklediğiniz çıkmış sınav dosyasından (“${pq.sourceDocName}”) doğrudan aktarıldı.`,
      sourceExcerpt: pq.prompt,
      sourceDocName: pq.sourceDocName,
      questionType: 'cikmis_tarz',
      priority: 'cok_yuksek',
      matchedKeywords: [],
      examReason: 'Doğrudan önceki sınavda sorulmuş gerçek soru.',
      isFromPastExam: true,
    });
  }

  // 2. Generate smart questions from prioritized lecture note sentences
  for (let i = 0; i < scoredSentences.length && questions.length < 32; i += 1) {
    const s = scoredSentences[i];
    const priority = getPriorityFromScore(s.score, hasPastExams);
    const seed = `${s.text}_${i}`;
    let candidateQ: QuizQuestion | null = null;

    // Strategy A: Definition -> Concept question
    if (s.definitionPair && s.definitionPair.definition.length >= 20) {
      const targetTerm = trUpperFirst(s.definitionPair.term);
      const distractors = seededShuffle(
        Array.from(
          new Set(
            [...definitionPool, ...topNoteTermPool].filter(
              (t) =>
                trLower(t) !== trLower(targetTerm) &&
                !trLower(s.definitionPair!.definition).includes(trLower(t)) &&
                t.length >= 3
            )
          )
        ),
        seed
      ).slice(0, 3);

      if (distractors.length === 3) {
        const allOptions = seededShuffle([targetTerm, ...distractors], `${seed}_opts`) as [
          string,
          string,
          string,
          string,
        ];
        candidateQ = {
          id: `q_def_${Date.now()}_${i}`,
          prompt: `Notlara göre “${trUpperFirst(s.definitionPair.definition)}” şeklinde tanımlanan kavram hangisidir?`,
          options: allOptions,
          correctIndex: allOptions.indexOf(targetTerm),
          explanation: `Doğru yanıt ${targetTerm}. Kaynak ifade: ${s.text}`,
          sourceExcerpt: s.text,
          sourceDocName: s.sourceDocName,
          questionType: 'tanim',
          priority,
          matchedKeywords: s.matchedKeywords,
          examReason: hasPastExams
            ? s.matchedKeywords.length > 0
              ? `Çıkmış sorulardaki ${s.matchedKeywords.slice(0, 2).join(', ')} kavramlarıyla bağlantılı.`
              : 'Tanım kalıbı sınavlarda en sık sorulan soru türlerindendir.'
            : 'Tanım cümleleri çoktan seçmeli sınavlarda doğrudan sorulmaya uygundur.',
          isFromPastExam: false,
        };
      }
    }

    // Strategy B: Year / Percentage / Numeric question
    if (!candidateQ) {
      const numMatch = s.text.match(/(%\s*\d+|\d+\s*%|\b(?:1\d{3}|20\d{2})\b|\b\d+\s*(?:ATP|yıl|yüzyıl|madde|evre|aşama|kromozom|gün|ay|kat|oran)\b)/i);
      if (numMatch) {
        const targetNum = numMatch[0].trim();
        const distractors = buildNumericDistractors(targetNum, seed);
        if (distractors.length === 3) {
          const masked = s.text.replace(targetNum, '________');
          const allOptions = seededShuffle([targetNum, ...distractors], `${seed}_num`) as [
            string,
            string,
            string,
            string,
          ];
          candidateQ = {
            id: `q_num_${Date.now()}_${i}`,
            prompt: `Aşağıdaki bilgide boş bırakılan tarih veya sayısal değer hangisidir? “${masked}”`,
            options: allOptions,
            correctIndex: allOptions.indexOf(targetNum),
            explanation: `Doğru değer: ${targetNum}. Tam bilgi: ${s.text}`,
            sourceExcerpt: s.text,
            sourceDocName: s.sourceDocName,
            questionType: 'tarih_sayi',
            priority,
            matchedKeywords: s.matchedKeywords,
            examReason: hasPastExams
              ? 'Çıkmış sorulardaki sayı/tarih kalıplarına benzer net bir bilgi.'
              : 'Tarih, oran ve sayısal veriler sınavlarda ayırt edici şık olarak sık kullanılır.',
            isFromPastExam: false,
          };
        }
      }
    }

    // Strategy C: High-value Cloze (Kavram Boşluk Doldurma)
    if (!candidateQ) {
      const keywordCandidates = s.tokens
        .filter((t) => !t.isNumber && t.display.length >= 5)
        .sort((a, b) => {
          const aExam = examStemFreq.get(a.stem)?.count || 0;
          const bExam = examStemFreq.get(b.stem)?.count || 0;
          if (bExam !== aExam) return bExam - aExam;
          return (noteStemFreq.get(b.stem)?.count || 0) - (noteStemFreq.get(a.stem)?.count || 0);
        });

      const chosen = keywordCandidates[0];
      if (chosen) {
        const correctLabel = trUpperFirst(chosen.display);
        const distractors = seededShuffle(
          topNoteTermPool.filter(
            (term) =>
              trLower(term) !== trLower(correctLabel) &&
              stemTurkish(term) !== chosen.stem &&
              !trLower(s.text).includes(stemTurkish(term))
          ),
          seed
        ).slice(0, 3);

        if (distractors.length === 3) {
          const wordRx = new RegExp(`\\b${chosen.display.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
          const masked = s.text.replace(wordRx, '________');
          if (masked !== s.text) {
            const allOptions = seededShuffle([correctLabel, ...distractors], `${seed}_cloze`) as [
              string,
              string,
              string,
              string,
            ];
            const qType: QuestionType = s.patterns.includes('neden_sonuc')
              ? 'neden_sonuc'
              : s.patterns.includes('olumsuz')
                ? 'olumsuz'
                : 'bosluk';

            candidateQ = {
              id: `q_cloze_${Date.now()}_${i}`,
              prompt: `Ders notlarınızdaki bu ifadede boş bırakılan yere hangisi gelmelidir? “${masked}”`,
              options: allOptions,
              correctIndex: allOptions.indexOf(correctLabel),
              explanation: `Doğru yanıt: ${correctLabel}. Tam cümle: ${s.text}`,
              sourceExcerpt: s.text,
              sourceDocName: s.sourceDocName,
              questionType: qType,
              priority,
              matchedKeywords: s.matchedKeywords,
              examReason: hasPastExams
                ? s.matchedKeywords.length > 0
                  ? `Çıkmış sorularda geçen ${s.matchedKeywords.slice(0, 2).join(', ')} vurgusuyla eşleşiyor.`
                  : 'Ders notlarındaki anahtar kavramlardan üretilen tamamlayıcı soru.'
                : 'Sık tekrar eden kilit kavramı pekiştirmek için seçildi.',
              isFromPastExam: false,
            };
          }
        }
      }
    }

    if (candidateQ) {
      const fp = trLower(candidateQ.prompt).slice(0, 48);
      if (!usedPromptFingerprints.has(fp)) {
        usedPromptFingerprints.add(fp);
        questions.push(candidateQ);
      }
    }
  }

  // Build Flashcards (Bilgi Kartları)
  const flashcards: FlashcardItem[] = [];
  for (let i = 0; i < scoredSentences.length && flashcards.length < 24; i += 1) {
    const s = scoredSentences[i];
    const priority = getPriorityFromScore(s.score, hasPastExams);
    const mainPattern: PatternKey = s.patterns[0] || (s.definitionPair ? 'tanim' : 'siniflama');

    if (s.definitionPair) {
      flashcards.push({
        id: `card_${Date.now()}_${i}`,
        front: trUpperFirst(s.definitionPair.term),
        back: trUpperFirst(s.definitionPair.definition),
        hint: `Çıkmış soru bağlantısı: ${PATTERN_LABELS[mainPattern]}`,
        sourceDocName: s.sourceDocName,
        priority,
        mastered: false,
        patternLabel: PATTERN_LABELS[mainPattern],
      });
    } else if (s.matchedKeywords.length > 0) {
      flashcards.push({
        id: `card_${Date.now()}_${i}`,
        front: `${s.matchedKeywords.slice(0, 2).join(' · ')} ile ilgili kritik nokta nedir?`,
        back: s.text,
        hint: suggestQuestionStyle(s.patterns),
        sourceDocName: s.sourceDocName,
        priority,
        mastered: false,
        patternLabel: PATTERN_LABELS[mainPattern],
      });
    }
  }

  const topPattern = patterns[0];
  const topKwNames = finalKeywords
    .filter((k) => (hasPastExams ? k.examCount > 0 : k.noteCount > 1))
    .slice(0, 3)
    .map((k) => k.label);

  const focusHint = hasPastExams
    ? topKwNames.length > 0
      ? `Önceki sınavlar en çok ${topKwNames.join(', ')} kavramlarına ve ${topPattern.label.toLowerCase()} sorularına yoğunlaşıyor.`
      : `Çıkmış sınavlarda ağırlıklı olarak ${topPattern.label.toLowerCase()} yapısında sorular tespit edildi.`
    : 'Çıkmış soru dosyası eklediğinizde analiz, önceki sınav eğilimlerine göre otomatik yeniden sıralanır.';

  return {
    analysis: {
      totalExamQuestionsDetected: hasPastExams ? estimateExamQuestionCount(examDocs) : 0,
      totalNoteSentences: allNoteSentences.length,
      patterns,
      topKeywords: finalKeywords,
      focusHint,
      hasPastExams,
    },
    notes,
    questions,
    flashcards,
  };
}
