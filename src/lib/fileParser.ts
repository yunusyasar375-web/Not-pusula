import type {DocRole, UploadedDocument} from '../types/study';

let pdfWorkerConfigured = false;

async function getPdfJs() {
  const pdfjs = await import('pdfjs-dist');
  if (!pdfWorkerConfigured) {
    // Use local bundled worker copied into /public so PDF extraction works 100% offline.
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    pdfWorkerConfigured = true;
  }
  return pdfjs;
}

function countWords(text: string): number {
  const matches = text.trim().match(/\S+/g);
  return matches ? matches.length : 0;
}

function normalizeExtractedText(input: string): string {
  return input
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function extractPdfText(file: File): Promise<{text: string; pageCount: number}> {
  const arrayBuffer = await file.arrayBuffer();
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(arrayBuffer),
    useWorkerFetch: false,
  });
  const pdf = await loadingTask.promise;
  const pageCount = pdf.numPages;
  const pageTexts: string[] = [];

  for (let i = 1; i <= pageCount; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = '';
    let lastY: number | null = null;

    for (const item of content.items) {
      if ('str' in item) {
        const y = Array.isArray(item.transform) ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = item.str;
        } else {
          currentLine += (currentLine && !currentLine.endsWith(' ') && !item.str.startsWith(' ') ? ' ' : '') + item.str;
        }
        if (y !== null) lastY = y;
      }
    }
    if (currentLine.trim()) lines.push(currentLine.trim());
    pageTexts.push(lines.join('\n'));
  }

  return {
    text: normalizeExtractedText(pageTexts.join('\n\n')),
    pageCount,
  };
}

async function extractDocxText(file: File): Promise<{text: string; pageCount: number}> {
  const arrayBuffer = await file.arrayBuffer();
  const mammoth = await import('mammoth');
  const result = await mammoth.extractRawText({arrayBuffer});
  const cleaned = normalizeExtractedText(result.value || '');
  const estimatedPages = Math.max(1, Math.ceil(countWords(cleaned) / 380));
  return {
    text: cleaned,
    pageCount: estimatedPages,
  };
}

async function extractPlainText(file: File): Promise<{text: string; pageCount: number}> {
  const raw = await file.text();
  const cleaned = normalizeExtractedText(raw);
  const estimatedPages = Math.max(1, Math.ceil(countWords(cleaned) / 380));
  return {
    text: cleaned,
    pageCount: estimatedPages,
  };
}

export async function parseStudyFile(file: File, role: DocRole): Promise<UploadedDocument> {
  const lowerName = file.name.toLowerCase();
  const maxBytes = 40 * 1024 * 1024;

  if (file.size > maxBytes) {
    throw new Error('Dosya boyutu 40 MB sınırını aşıyor. Lütfen daha küçük bir dosya seçin.');
  }

  let fileType: UploadedDocument['fileType'];
  let extracted: {text: string; pageCount: number};

  if (lowerName.endsWith('.pdf')) {
    fileType = 'pdf';
    extracted = await extractPdfText(file);
  } else if (lowerName.endsWith('.docx')) {
    fileType = 'docx';
    extracted = await extractDocxText(file);
  } else if (lowerName.endsWith('.doc')) {
    throw new Error(
      'Eski .doc biçimi çevrim dışı doğrudan okunamıyor. Lütfen Word’de .docx veya .pdf olarak kaydedip yükleyin.'
    );
  } else if (lowerName.endsWith('.txt') || lowerName.endsWith('.md')) {
    fileType = 'txt';
    extracted = await extractPlainText(file);
  } else {
    throw new Error(
      'Desteklenmeyen dosya türü. Lütfen .pdf, .docx, .txt veya .md dosyası yükleyin.'
    );
  }

  if (!extracted.text || countWords(extracted.text) < 8) {
    throw new Error(
      fileType === 'pdf'
        ? 'Bu PDF dosyasında seçilebilir metin bulunamadı. Taranmış görsel PDF’ler yerine metin tabanlı PDF veya Word (.docx) yükleyin.'
        : 'Dosya içeriği boş veya analiz için çok kısa görünüyor.'
    );
  }

  return {
    id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: file.name,
    role,
    fileType,
    sizeBytes: file.size,
    pageCount: extracted.pageCount,
    rawText: extracted.text,
    wordCount: countWords(extracted.text),
    addedAt: new Date().toISOString(),
  };
}

export function createManualDocument(
  title: string,
  text: string,
  role: DocRole
): UploadedDocument {
  const cleaned = normalizeExtractedText(text);
  const words = countWords(cleaned);
  return {
    id: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: title.trim() || (role === 'exam' ? 'Yapıştırılan Çıkmış Sorular' : 'Yapıştırılan Ders Notu'),
    role,
    fileType: 'manual',
    sizeBytes: new Blob([cleaned]).size,
    pageCount: Math.max(1, Math.ceil(words / 380)),
    rawText: cleaned,
    wordCount: words,
    addedAt: new Date().toISOString(),
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
