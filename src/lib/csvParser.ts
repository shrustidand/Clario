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

export interface ImportedEmployeeBatch {
  key: string;
  employeeName: string;
  employeeId: string;
  roleTitle: string;
  department: string;
  companyContext: string;
  reviewCycle: string;
  entries: FeedbackEntry[];
}

export interface ParseImportResult {
  entries: FeedbackEntry[];
  warnings: string[];
  employeeBatches: ImportedEmployeeBatch[];
}

export function parseFeedbackImport(rawText: string): ParseImportResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { entries: [], warnings: ['No input provided.'], employeeBatches: [] };
  }

  const warnings: string[] = [];
  const rows = parseCsvRows(trimmed);

  // Detect if header row exists
  let startIdx = 0;
  let groupCol = 0;
  let ratingCol = 1;
  let commentCol = 2;
  let nameCol = -1;
  let empNameCol = -1;
  let empIdCol = -1;
  let roleCol = -1;
  let deptCol = -1;
  let companyCol = -1;
  let cycleCol = -1;

  if (rows.length > 0) {
    const headerLower = rows[0].map((c) => c.toLowerCase().replace(/[^a-z0-9_]/g, ''));
    const hasHeader = headerLower.some((h) =>
      ['rater_group', 'ratergroup', 'group', 'comment', 'feedback', 'rating', 'employee_name', 'employeename'].includes(h)
    );

    if (hasHeader) {
      startIdx = 1;
      const gIdx = headerLower.findIndex((h) =>
        ['rater_group', 'ratergroup', 'group', 'relationship'].includes(h)
      );
      const rIdx = headerLower.findIndex((h) => ['rating', 'score', 'stars'].includes(h));
      const cIdx = headerLower.findIndex((h) =>
        ['comment', 'feedback', 'text', 'response', 'notes'].includes(h)
      );
      const nIdx = headerLower.findIndex((h) =>
        ['rater_name', 'ratername', 'rater'].includes(h)
      );
      const enIdx = headerLower.findIndex((h) =>
        ['employee_name', 'employeename', 'employee', 'subject_name'].includes(h)
      );
      const eidIdx = headerLower.findIndex((h) =>
        ['employee_id', 'employeeid', 'emp_id', 'empid'].includes(h)
      );
      const rtIdx = headerLower.findIndex((h) =>
        ['role_title', 'roletitle', 'title', 'designation'].includes(h)
      );
      const dpIdx = headerLower.findIndex((h) =>
        ['department', 'dept', 'function'].includes(h)
      );
      const ccIdx = headerLower.findIndex((h) =>
        ['company_context', 'companycontext', 'company', 'enterprise_context'].includes(h)
      );
      const cyIdx = headerLower.findIndex((h) =>
        ['review_cycle', 'reviewcycle', 'cycle'].includes(h)
      );

      if (gIdx !== -1) groupCol = gIdx;
      if (rIdx !== -1) ratingCol = rIdx;
      if (cIdx !== -1) commentCol = cIdx;
      if (nIdx !== -1) nameCol = nIdx;
      empNameCol = enIdx;
      empIdCol = eidIdx;
      roleCol = rtIdx;
      deptCol = dpIdx;
      companyCol = ccIdx;
      cycleCol = cyIdx;
    }
  }

  const entries: FeedbackEntry[] = [];
  const batchMap = new Map<string, ImportedEmployeeBatch>();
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

    const entry: FeedbackEntry = {
      id: `imp-${now}-${i}`,
      raterName: nameCol !== -1 ? cols[nameCol] ?? '' : '',
      raterId: '',
      raterGroup: normalizeRaterGroup(rawGroup),
      rating,
      comment: comment.trim(),
    };
    entries.push(entry);

    if (empNameCol !== -1 || empIdCol !== -1) {
      const eName = (empNameCol !== -1 ? cols[empNameCol] : '') || '';
      const eId = (empIdCol !== -1 ? cols[empIdCol] : '') || '';
      const key = `${eId.trim().toLowerCase()}|${eName.trim().toLowerCase()}` || 'employee-1';
      let batch = batchMap.get(key);
      if (!batch) {
        batch = {
          key,
          employeeName: eName.trim() || eId.trim() || `Employee ${batchMap.size + 1}`,
          employeeId: eId.trim(),
          roleTitle: (roleCol !== -1 ? cols[roleCol]?.trim() : '') || '',
          department: (deptCol !== -1 ? cols[deptCol]?.trim() : '') || '',
          companyContext: (companyCol !== -1 ? cols[companyCol]?.trim() : '') || '',
          reviewCycle: (cycleCol !== -1 ? cols[cycleCol]?.trim() : '') || 'H2 FY26 Developmental 360',
          entries: [],
        };
        batchMap.set(key, batch);
      }
      batch.entries.push(entry);
    }
  }

  const employeeBatches = Array.from(batchMap.values());
  return {
    entries: employeeBatches.length > 0 ? employeeBatches[0].entries : entries,
    warnings,
    employeeBatches,
  };
}
