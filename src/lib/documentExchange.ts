import { generateBoardSvgString } from '@/lib/chessThemes';
import {
  A4_DIMENSIONS,
  Book,
  ImageElement,
  Page,
  PageElement,
  TableElement,
  TextElement,
} from '@/types/studio';

export const IMPORT_LIMITS = {
  maxFileSizeBytes: 5 * 1024 * 1024, // 5 MB
  maxPages: 40,
  maxElementsPerPage: 40,
};

export function sanitizeFilename(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, ' ');
  return cleaned || 'CHESSIUM-Book';
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildBookDocumentHtml(book: Book, pages: Page[]): string {
  const bodyParts = pages.map((page, idx) => {
    const sorted = [...page.elements].sort((a, b) => a.zIndex - b.zIndex);
    const elementsHtml = sorted
      .map((el) => {
        if (el.type === 'text') {
          const tag = el.style.fontSize >= 22 ? 'h2' : 'p';
          return `<${tag} style="font-family:${escapeHtml(el.style.fontFamily)};font-size:${el.style.fontSize}px;color:${escapeHtml(el.style.color)};text-align:${el.style.textAlign};white-space:pre-wrap;margin:8px 0;">${escapeHtml(el.content)}</${tag}>`;
        }
        if (el.type === 'image') {
          return `<div style="margin:10px 0;"><img src="${el.src}" alt="${escapeHtml(el.alt)}" style="max-width:100%;height:auto;" /></div>`;
        }
        if (el.type === 'table') {
          const rows = el.cells
            .map(
              (row, rIdx) =>
                `<tr>${row
                  .map(
                    (cell) =>
                      `<td style="border:1px solid #C8C2B4;padding:6px 8px;background:${rIdx === 0 && el.hasHeaderRow ? el.headerBg : '#FFFFFF'};color:${rIdx === 0 && el.hasHeaderRow ? el.headerColor : '#1C221E'};">${escapeHtml(cell)}</td>`
                  )
                  .join('')}</tr>`
            )
            .join('');
          return `<table style="border-collapse:collapse;width:100%;margin:10px 0;">${rows}</table>`;
        }
        if (el.type === 'chessboard') {
          const svg = generateBoardSvgString({
            fen: el.fen,
            orientation: el.orientation,
            boardTheme: el.boardTheme,
            pieceSet: el.pieceSet,
            showCoordinates: el.showCoordinates,
            arrows: el.arrows,
            annotations: el.annotations,
          });
          const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
          return `<div style="margin:12px 0;text-align:center;"><img src="${dataUri}" alt="Chess Diagram" width="320" height="320" />${
            el.caption
              ? `<div style="font-size:12px;color:#555;margin-top:4px;">${escapeHtml(el.caption)}</div>`
              : ''
          }</div>`;
        }
        return '';
      })
      .join('\n');

    return `<section style="page-break-after:always;margin-bottom:24px;">
      <div style="font-size:11px;color:#777;border-bottom:1px solid #ddd;padding-bottom:4px;margin-bottom:12px;">
        ${escapeHtml(page.headerText || book.title)} — ${idx + 1}
      </div>
      ${elementsHtml}
    </section>`;
  });

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="${book.language}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(book.title)}</title>
</head>
<body style="font-family:Georgia,serif;color:#1C221E;max-width:760px;margin:24px auto;">
  <h1>${escapeHtml(book.title)}</h1>
  ${book.subtitle ? `<p style="color:#5A635D;"><em>${escapeHtml(book.subtitle)}</em></p>` : ''}
  ${bodyParts.join('\n')}
</body>
</html>`;
}

export interface GoogleDocsImportPreview {
  pages: Page[];
  warnings: string[];
  headingCount: number;
  paragraphCount: number;
  tableCount: number;
  imageCount: number;
}

function makeUid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function parseGoogleDocsExportToPages(params: {
  bookId: string;
  startOrder: number;
  fileName: string;
  content: string;
  fileSizeBytes: number;
}): { preview?: GoogleDocsImportPreview; error?: string } {
  if (params.fileSizeBytes > IMPORT_LIMITS.maxFileSizeBytes) {
    return {
      error: `File exceeds the ${Math.round(IMPORT_LIMITS.maxFileSizeBytes / (1024 * 1024))} MB import limit.`,
    };
  }

  const trimmed = params.content.trim();
  if (!trimmed) {
    return { error: 'The selected document is empty.' };
  }

  const warnings: string[] = [];
  const isHtml =
    params.fileName.toLowerCase().endsWith('.html') ||
    params.fileName.toLowerCase().endsWith('.htm') ||
    trimmed.startsWith('<');

  const blocks: PageElement[] = [];
  let headingCount = 0;
  let paragraphCount = 0;
  let tableCount = 0;
  let imageCount = 0;

  if (isHtml && typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(trimmed, 'text/html');
    const nodes = Array.from(
      doc.body.querySelectorAll('h1, h2, h3, h4, p, ul, ol, table, img')
    );
    for (const node of nodes) {
      const tag = node.tagName.toLowerCase();
      if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
        const text = node.textContent?.trim();
        if (!text) continue;
        headingCount++;
        const el: TextElement = {
          id: makeUid('txt'),
          type: 'text',
          x: 64,
          y: 72,
          width: 660,
          height: tag === 'h1' ? 54 : 42,
          rotation: 0,
          zIndex: blocks.length + 1,
          opacity: 1,
          locked: false,
          content: text,
          style: {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: tag === 'h1' ? 24 : tag === 'h2' ? 19 : 16,
            fontWeight: 'bold',
            fontStyle: 'normal',
            textAlign: 'left',
            color: '#1C221E',
            backgroundColor: 'transparent',
            lineHeight: 1.3,
            letterSpacing: 0,
            padding: 4,
            direction: 'auto',
          },
        };
        blocks.push(el);
      } else if (tag === 'p' || tag === 'ul' || tag === 'ol') {
        const text =
          tag === 'ul' || tag === 'ol'
            ? Array.from(node.querySelectorAll('li'))
                .map((li, i) =>
                  tag === 'ol'
                    ? `${i + 1}. ${li.textContent?.trim() ?? ''}`
                    : `• ${li.textContent?.trim() ?? ''}`
                )
                .join('\n')
            : node.textContent?.trim();
        if (!text) continue;
        paragraphCount++;
        const estHeight = Math.min(260, Math.max(44, Math.ceil(text.length / 70) * 24 + 16));
        const el: TextElement = {
          id: makeUid('txt'),
          type: 'text',
          x: 64,
          y: 72,
          width: 660,
          height: estHeight,
          rotation: 0,
          zIndex: blocks.length + 1,
          opacity: 1,
          locked: false,
          content: text,
          style: {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: 14,
            fontWeight: 'normal',
            fontStyle: 'normal',
            textAlign: 'left',
            color: '#2B312D',
            backgroundColor: 'transparent',
            lineHeight: 1.55,
            letterSpacing: 0,
            padding: 4,
            direction: 'auto',
          },
        };
        blocks.push(el);
      } else if (tag === 'table') {
        const rows = Array.from(node.querySelectorAll('tr')).map((tr) =>
          Array.from(tr.querySelectorAll('th, td')).map(
            (cell) => cell.textContent?.trim() ?? ''
          )
        );
        if (rows.length === 0) continue;
        const maxCols = Math.max(1, ...rows.map((r) => r.length));
        const normalized = rows
          .slice(0, 12)
          .map((r) => Array.from({ length: maxCols }, (_, i) => r[i] ?? ''));
        tableCount++;
        const el: TableElement = {
          id: makeUid('tbl'),
          type: 'table',
          x: 64,
          y: 72,
          width: 660,
          height: Math.min(340, normalized.length * 36 + 16),
          rotation: 0,
          zIndex: blocks.length + 1,
          opacity: 1,
          locked: false,
          rows: normalized.length,
          cols: maxCols,
          cells: normalized,
          hasHeaderRow: true,
          headerBg: '#1C221E',
          headerColor: '#FAF7F0',
          cellBg: '#FFFDF8',
          altRowBg: '#F6F2E9',
          borderColor: '#D8D0C0',
          textColor: '#1C221E',
          fontSize: 12,
        };
        blocks.push(el);
      } else if (tag === 'img') {
        const src = node.getAttribute('src') ?? '';
        if (src.startsWith('data:image/')) {
          imageCount++;
          const el: ImageElement = {
            id: makeUid('img'),
            type: 'image',
            x: 64,
            y: 72,
            width: 320,
            height: 220,
            rotation: 0,
            zIndex: blocks.length + 1,
            opacity: 1,
            locked: false,
            src,
            alt: node.getAttribute('alt') || 'Imported image',
            objectFit: 'contain',
            crop: { x: 0, y: 0, scale: 1 },
            borderRadius: 4,
          };
          blocks.push(el);
        } else if (src) {
          warnings.push(
            'External image URLs in Google Docs HTML cannot be embedded offline; export with embedded data URLs or re-upload images in the editor.'
          );
        }
      }
    }
  } else {
    const chunks = trimmed.split(/\n{2,}/).filter((c) => c.trim());
    for (const chunk of chunks) {
      paragraphCount++;
      const text = chunk.trim();
      const el: TextElement = {
        id: makeUid('txt'),
        type: 'text',
        x: 64,
        y: 72,
        width: 660,
        height: Math.min(260, Math.max(44, Math.ceil(text.length / 70) * 24 + 16)),
        rotation: 0,
        zIndex: blocks.length + 1,
        opacity: 1,
        locked: false,
        content: text,
        style: {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: 14,
          fontWeight: 'normal',
          fontStyle: 'normal',
          textAlign: 'left',
          color: '#2B312D',
          backgroundColor: 'transparent',
          lineHeight: 1.55,
          letterSpacing: 0,
          padding: 4,
          direction: 'auto',
        },
      };
      blocks.push(el);
    }
  }

  if (blocks.length === 0) {
    return {
      error:
        'No readable headings, paragraphs, tables, or images were found in this file.',
    };
  }

  // Paginate blocks onto standard pages
  const dims = A4_DIMENSIONS.portrait;
  const maxContentBottom = dims.height - 84;
  const pages: Page[] = [];
  let currentY = 72;
  let currentElements: PageElement[] = [];

  const flushPage = () => {
    if (currentElements.length === 0) return;
    pages.push({
      id: makeUid('page'),
      bookId: params.bookId,
      order: params.startOrder + pages.length,
      title: `${params.fileName.replace(/\.[^.]+$/, '')} (${pages.length + 1})`,
      orientation: 'portrait',
      backgroundColor: '#FFFDF8',
      showHeader: true,
      headerText: params.fileName.replace(/\.[^.]+$/, ''),
      showFooter: true,
      footerText: 'Imported from Google Docs',
      showPageNumber: true,
      marginMm: 16,
      elements: currentElements,
    });
    currentElements = [];
    currentY = 72;
  };

  for (const block of blocks) {
    if (
      currentY + block.height > maxContentBottom ||
      currentElements.length >= IMPORT_LIMITS.maxElementsPerPage
    ) {
      flushPage();
    }
    if (pages.length >= IMPORT_LIMITS.maxPages) {
      warnings.push(
        `Document truncated at the ${IMPORT_LIMITS.maxPages}-page import limit.`
      );
      break;
    }
    currentElements.push({ ...block, y: currentY });
    currentY += block.height + 14;
  }
  flushPage();

  return {
    preview: {
      pages,
      warnings: Array.from(new Set(warnings)),
      headingCount,
      paragraphCount,
      tableCount,
      imageCount,
    },
  };
}
