export type ThemeId = 'daylight' | 'mediterranean' | 'sunset' | 'sage' | 'night';

export type DocRole = 'note' | 'exam';

export type PriorityLevel = 'cok_yuksek' | 'yuksek' | 'orta' | 'destekleyici';

export type QuestionType =
  | 'tanim'
  | 'bosluk'
  | 'tarih_sayi'
  | 'neden_sonuc'
  | 'olumsuz'
  | 'cikmis_tarz';

export type PatternKey =
  | 'tanim'
  | 'neden_sonuc'
  | 'tarih_sayi'
  | 'olumsuz'
  | 'siniflama'
  | 'kisi_kurum'
  | 'karsilastirma';

export interface UploadedDocument {
  id: string;
  name: string;
  role: DocRole;
  fileType: 'pdf' | 'docx' | 'txt' | 'manual';
  sizeBytes: number;
  pageCount: number;
  rawText: string;
  wordCount: number;
  addedAt: string;
}

export interface PatternWeight {
  key: PatternKey;
  label: string;
  count: number;
  share: number;
}

export interface KeywordWeight {
  stem: string;
  label: string;
  examCount: number;
  noteCount: number;
  combinedScore: number;
}

export interface ExamAnalysisSummary {
  totalExamQuestionsDetected: number;
  totalNoteSentences: number;
  patterns: PatternWeight[];
  topKeywords: KeywordWeight[];
  focusHint: string;
  hasPastExams: boolean;
}

export interface StudyNoteCard {
  id: string;
  title: string;
  summary: string;
  excerpt: string;
  sourceDocName: string;
  priority: PriorityLevel;
  score: number;
  reason: string;
  suggestedQuestionStyle: string;
  matchedKeywords: string[];
  patternTag: PatternKey;
  learned: boolean;
  bookmarked: boolean;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  sourceExcerpt: string;
  sourceDocName: string;
  questionType: QuestionType;
  priority: PriorityLevel;
  matchedKeywords: string[];
  examReason: string;
  isFromPastExam: boolean;
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  hint: string;
  sourceDocName: string;
  priority: PriorityLevel;
  mastered: boolean;
  patternLabel: string;
}

export interface QuizAttempt {
  id: string;
  deckId: string;
  completedAt: string;
  total: number;
  correct: number;
  wrongQuestionIds: string[];
  mode: 'karma' | 'oncelikli' | 'tekrar' | 'cikmis';
}

export interface StudyDeck {
  id: string;
  title: string;
  subject: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
  documents: UploadedDocument[];
  analysis: ExamAnalysisSummary;
  notes: StudyNoteCard[];
  questions: QuizQuestion[];
  flashcards: FlashcardItem[];
  missedQuestionIds: string[];
  attempts: QuizAttempt[];
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  theme: ThemeId;
  decks: StudyDeck[];
}

export type AppView = 'home' | 'upload' | 'radar' | 'quiz' | 'cards' | 'library' | 'install';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  shortDesc: string;
  isDark: boolean;
  swatchStyle: string;
}

export const THEME_OPTIONS: ThemeMeta[] = [
  {
    id: 'daylight',
    name: 'Gün Işığı',
    shortDesc: 'Ferah ve net',
    isDark: false,
    swatchStyle: 'linear-gradient(135deg, #f6f8f8 0%, #c8e6e2 55%, #fde68a 100%)',
  },
  {
    id: 'mediterranean',
    name: 'Akdeniz',
    shortDesc: 'Deniz esintisi',
    isDark: false,
    swatchStyle: 'linear-gradient(135deg, #e0f2fe 0%, #7dd3fc 52%, #99f6e4 100%)',
  },
  {
    id: 'sunset',
    name: 'Gün Batımı',
    shortDesc: 'Sıcak şeftali',
    isDark: false,
    swatchStyle: 'linear-gradient(135deg, #ffedd5 0%, #fdba74 52%, #fecdd3 100%)',
  },
  {
    id: 'sage',
    name: 'Orman',
    shortDesc: 'Sakin adaçayı',
    isDark: false,
    swatchStyle: 'linear-gradient(135deg, #dcfce7 0%, #86efac 52%, #fef08a 100%)',
  },
  {
    id: 'night',
    name: 'Gece',
    shortDesc: 'Göz dostu koyu',
    isDark: true,
    swatchStyle: 'linear-gradient(135deg, #0f172a 0%, #115e59 55%, #b45309 100%)',
  },
];

export const PRIORITY_META: Record<
  PriorityLevel,
  {label: string; shortLabel: string; rank: number}
> = {
  cok_yuksek: {label: 'Çok Yüksek Olasılık', shortLabel: 'Çok Yüksek', rank: 4},
  yuksek: {label: 'Yüksek Olasılık', shortLabel: 'Yüksek', rank: 3},
  orta: {label: 'Orta Olasılık', shortLabel: 'Orta', rank: 2},
  destekleyici: {label: 'Destekleyici Konu', shortLabel: 'Destekleyici', rank: 1},
};

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  tanim: 'Tanım Sorusu',
  bosluk: 'Kavram / Boşluk',
  tarih_sayi: 'Tarih ve Sayı',
  neden_sonuc: 'Neden – Sonuç',
  olumsuz: 'Hangisi Yanlıştır?',
  cikmis_tarz: 'Çıkmış Soru',
};
