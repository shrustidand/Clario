import type { FeedbackEntry, RaterGroup } from '../types/feedback.ts';

function normalizeRaterGroup(raw: string): RaterGroup {
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === 'self' || cleaned.includes('self')) return 'Self';
  if (
    cleaned === 'manager' ||
    cleaned.includes('manager') ||
    cleaned.includes('supervisor') ||
    cleaned.includes('boss') ||
    cleaned.includes('skip')
  ) {
    return 'Manager';
  }
  if (
    cleaned === 'direct report' ||
    cleaned.includes('report') ||
    cleaned.includes('subordinate') ||
    cleaned.includes('team member') ||
    cleaned.includes('dr')
  ) {
    return 'Direct Report';
  }
  return 'Peer';
}

function parseCsvRows(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) {
    rows.push(row);
  }
  return rows;
}

export interface ParseImportResult {
  entries: FeedbackEntry[];
  warnings: string[];
}

export function parseFeedbackImport(rawText: string): ParseImportResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { entries: [], warnings: ['No input provided.'] };
  }

  const warnings: string[] = [];
  const rows = parseCsvRows(trimmed);

  // Detect if header row exists
  let startIdx = 0;
  let groupCol = 0;
  let ratingCol = 1;
  let commentCol = 2;
  let nameCol = -1;

  if (rows.length > 0) {
    const headerLower = rows[0].map((c) => c.toLowerCase().replace(/[^a-z0-9_]/g, ''));
    const hasHeader = headerLower.some((h) =>
      ['rater_group', 'ratergroup', 'group', 'comment', 'feedback', 'rating'].includes(h)
    );

    if (hasHeader) {
      startIdx = 1;
      const gIdx = headerLower.findIndex((h) =>
        ['rater_group', 'ratergroup', 'group', 'relationship', 'role'].includes(h)
      );
      const rIdx = headerLower.findIndex((h) => ['rating', 'score', 'stars'].includes(h));
      const cIdx = headerLower.findIndex((h) =>
        ['comment', 'feedback', 'text', 'response', 'notes'].includes(h)
      );
      const nIdx = headerLower.findIndex((h) =>
        ['rater_name', 'ratername', 'name', 'rater'].includes(h)
      );

      if (gIdx !== -1) groupCol = gIdx;
      if (rIdx !== -1) ratingCol = rIdx;
      if (cIdx !== -1) commentCol = cIdx;
      if (nIdx !== -1) nameCol = nIdx;
    }
  }

  const entries: FeedbackEntry[] = [];
  const now = Date.now();

  for (let i = startIdx; i < rows.length; i += 1) {
    const cols = rows[i];

    // Support pipe-separated or colon-separated raw paste lines like "Peer | 4 | Strong partner"
    if (cols.length === 1) {
      const single = cols[0];
      const pipeParts = single.split('|').map((p) => p.trim());
      if (pipeParts.length >= 2) {
        const group = normalizeRaterGroup(pipeParts[0]);
        const maybeNum = Number(pipeParts[1]);
        const hasRating = pipeParts.length >= 3 && !Number.isNaN(maybeNum) && maybeNum >= 1 && maybeNum <= 5;
        const comment = hasRating ? pipeParts.slice(2).join(' | ') : pipeParts.slice(1).join(' | ');
        if (comment.trim()) {
          entries.push({
            id: `imp-${now}-${i}`,
            raterName: '',
            raterId: '',
            raterGroup: group,
            rating: hasRating ? Math.round(maybeNum) : null,
            comment: comment.trim(),
          });
        }
        continue;
      }

      // Plain text line fallback -> treat as Peer comment
      if (single.length > 5) {
        entries.push({
          id: `imp-${now}-${i}`,
          raterName: '',
          raterId: '',
          raterGroup: 'Peer',
          rating: null,
          comment: single,
        });
      }
      continue;
    }

    const rawGroup = cols[groupCol] ?? 'Peer';
    const rawRating = cols[ratingCol] ?? '';
    let comment = cols[commentCol] ?? '';

    // If only 2 columns (rater_group, comment), handle gracefully
    if (cols.length === 2 && !comment) {
      comment = cols[1];
    }

    if (!comment.trim()) {
      warnings.push(`Row ${i + 1} skipped: empty comment.`);
      continue;
    }

    const parsedNum = Number(rawRating);
    const rating =
      rawRating.trim() !== '' && !Number.isNaN(parsedNum) && parsedNum >= 1 && parsedNum <= 5
        ? Math.round(parsedNum)
        : null;

    entries.push({
      id: `imp-${now}-${i}`,
      raterName: nameCol !== -1 ? cols[nameCol] ?? '' : '',
      raterId: '',
      raterGroup: normalizeRaterGroup(rawGroup),
      rating,
      comment: comment.trim(),
    });
  }

  return { entries, warnings };
}
