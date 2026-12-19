import type {BackupPayload, StudyDeck, ThemeId} from '../types/study';

const DB_NAME = 'notpusula-offline-db';
const DB_VERSION = 1;
const STORE_DECKS = 'decks';
const LS_FALLBACK_KEY = 'notpusula_decks_fallback_v1';
const LS_THEME_KEY = 'notpusula_theme_v1';
const LS_ACTIVE_DECK_KEY = 'notpusula_active_deck_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB desteklenmiyor.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_DECKS)) {
        db.createObjectStore(STORE_DECKS, {keyPath: 'id'});
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Veritabanı açılamadı.'));
  });
}

export async function loadDecks(): Promise<StudyDeck[]> {
  try {
    const db = await openDatabase();
    return await new Promise<StudyDeck[]>((resolve, reject) => {
      const tx = db.transaction(STORE_DECKS, 'readonly');
      const store = tx.objectStore(STORE_DECKS);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as StudyDeck[]) || [];
        rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(LS_FALLBACK_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as StudyDeck[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
}

export async function saveDeck(deck: StudyDeck): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DECKS, 'readwrite');
      tx.objectStore(STORE_DECKS).put(deck);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = await loadDecks();
    const filtered = existing.filter((d) => d.id !== deck.id);
    try {
      localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify([deck, ...filtered]));
    } catch {
      // Storage quota full
    }
  }
}

export async function deleteDeck(deckId: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DECKS, 'readwrite');
      tx.objectStore(STORE_DECKS).delete(deckId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = await loadDecks();
    const filtered = existing.filter((d) => d.id !== deckId);
    try {
      localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(filtered));
    } catch {
      // Ignore
    }
  }
}

export async function replaceAllDecks(decks: StudyDeck[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DECKS, 'readwrite');
      const store = tx.objectStore(STORE_DECKS);
      store.clear();
      for (const deck of decks) {
        store.put(deck);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(decks));
    } catch {
      // Ignore
    }
  }
}

export function loadSavedTheme(): ThemeId {
  try {
    const value = localStorage.getItem(LS_THEME_KEY) as ThemeId | null;
    if (
      value === 'daylight' ||
      value === 'mediterranean' ||
      value === 'sunset' ||
      value === 'sage' ||
      value === 'night'
    ) {
      return value;
    }
  } catch {
    // Ignore
  }
  return 'daylight';
}

export function saveTheme(theme: ThemeId): void {
  try {
    localStorage.setItem(LS_THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadActiveDeckId(): string | null {
  try {
    return localStorage.getItem(LS_ACTIVE_DECK_KEY);
  } catch {
    return null;
  }
}

export function saveActiveDeckId(id: string | null): void {
  try {
    if (id) localStorage.setItem(LS_ACTIVE_DECK_KEY, id);
    else localStorage.removeItem(LS_ACTIVE_DECK_KEY);
  } catch {
    // Ignore
  }
}

export function exportBackupJson(decks: StudyDeck[], theme: ThemeId): void {
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    theme,
    decks,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateLabel = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `notpusula-yedek-${dateLabel}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function parseBackupJson(file: File): Promise<BackupPayload> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<BackupPayload>;
  if (!parsed || !Array.isArray(parsed.decks)) {
    throw new Error('Geçersiz yedek dosyası. Lütfen NotPusula tarafından indirilen JSON dosyasını seçin.');
  }
  const validDecks = parsed.decks.filter(
    (d) => d && typeof d.id === 'string' && typeof d.title === 'string' && Array.isArray(d.questions)
  );
  return {
    version: 1,
    exportedAt: parsed.exportedAt || new Date().toISOString(),
    theme: parsed.theme || 'daylight',
    decks: validDecks,
  };
}
