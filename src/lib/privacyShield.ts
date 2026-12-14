import type {
  EmployeeContext,
  FeedbackEntry,
  MaskedFeedbackEntry,
  MaskedRaterGroup,
  PrivacyShieldResult,
  RaterGroup,
  RedactionCategory,
  RedactionRecord,
} from '../types/feedback.ts';

const EMPTY_CATEGORY_COUNTS = (): Record<RedactionCategory, number> => ({
  'Employee Name / ID': 0,
  'Rater Name / ID': 0,
  'Email Address': 0,
  'Phone Number': 0,
  'Gender Pronoun / Honorific': 0,
  'Age / DOB': 0,
  'Institute / College Brand': 0,
  'Medical / Health / Leave': 0,
  'Salary / CTC': 0,
});

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function letterSuffix(index: number): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (index < letters.length) return letters[index];
  return `${letters[Math.floor(index / 26) - 1]}${letters[index % 26]}`;
}

interface PatternRule {
  category: RedactionCategory;
  regex: RegExp;
  replacement: string;
}

const STATIC_RULES: PatternRule[] = [
  // Email addresses
  {
    category: 'Email Address',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    replacement: '[EMAIL_REDACTED]',
  },
  // Indian & international phone numbers
  {
    category: 'Phone Number',
    regex: /(?:\+91[\s-]?)?(?:\b0)?[6-9]\d{4}[\s-]?\d{5}\b|\b\d{3}[-.\s]\d{3}[-.\s]\d{4}\b/g,
    replacement: '[PHONE_REDACTED]',
  },
  // Salary / CTC / Compensation figures (INR, LPA, Lakhs, Cr, monthly comp)
  {
    category: 'Salary / CTC',
    regex:
      /(?:(?:₹|Rs\.?|INR)\s?\d[\d,]*(?:\.\d+)?\s?(?:LPA|lpa|lakhs?|lacs?|L|Cr|crores?|K|k|\/month|per\s+month|CTC)?\b|\b\d+(?:\.\d+)?\s?(?:LPA|lpa)\b|\b(?:CTC|package|salary|compensation|bonus|increment)\s+(?:of\s+)?(?:₹|Rs\.?|INR)?\s?\d[\d,]*(?:\.\d+)?\s?(?:LPA|lpa|lakhs?|lacs?|L|K|k|Cr)?\b|\b\d+(?:\.\d+)?L\s+(?:CTC|package|salary)\b)/gi,
    replacement: '[COMP_REDACTED]',
  },
  // Medical / Health / Maternity / Leave notes
  {
    category: 'Medical / Health / Leave',
    regex:
      /(?:\b(?:\d+[- ]?(?:month|week|day)s?\s+)?(?:maternity|paternity|medical|sick|health|sabbatical|pregnancy)\s+(?:leave|break|absence|condition|treatment|issues?|visits?|complications?)\b|\b(?:recent\s+|ongoing\s+|chronic\s+)?(?:thyroid|diabetes|diabetic|hypertension|depression|anxiety|chemo|chemotherapy|surgery|surgical|hospitali[sz](?:ed|ation)|miscarriage|pregnancy|back\s+pain|migraine|slip\s+disc|autoimmune)\s*(?:treatment|medication|condition|issues?|recovery|flare-?ups?|episodes?|visits?)?\b|\b(?:doctor(?:'s)?|clinic|hospital)\s+(?:visits?|appointments?)\b)/gi,
    replacement: '[MEDICAL_NOTE_REDACTED]',
  },
  // College / Institute brands (Indian & tier labels)
  {
    category: 'Institute / College Brand',
    regex:
      /\b(?:IIT(?:[\s-](?:Bombay|Delhi|Madras|Kanpur|Kharagpur|Roorkee|Guwahati|Hyderabad|BHU|Indore))?|IIM(?:[\s-](?:A|B|C|L|I|K|Ahmedabad|Bangalore|Calcutta|Lucknow|Indore|Kozhikode))?|NIT(?:[\s-](?:Trichy|Surathkal|Warangal|Calicut|Rourkela|Allahabad))?|BITS(?:[\s-]Pilani)?|IIIT(?:[\s-](?:Hyderabad|Bangalore|Allahabad))?|ISB|XLRI|FMS\s+Delhi|SPJIMR|DTU|NSIT|VIT|SRM|Tier[-\s]?[123]\s*(?:college|institute|university|engineering\s+college|B-?school|grad(?:uate)?)?|local\s+engineering\s+college|premier\s+institute)\b/gi,
    replacement: '[INSTITUTE_REDACTED]',
  },
  // Age / DOB / Years of age
  {
    category: 'Age / DOB',
    regex:
      /(?:\b(?:DOB|date\s+of\s+birth)\s*[:=-]?\s*\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b(?:aged?|age)\s*[:=]?\s*\d{2}\b|\b\d{2}\s*(?:years?\s+old|yrs?\s+old|y\/o|yo)\b|\bin\s+(?:his|her|their)\s+(?:early|mid|late)?\s*[2-6]0s\b|\bborn\s+in\s+(?:19[5-9]\d|200\d)\b)/gi,
    replacement: '[AGE_REDACTED]',
  },
  // Employee IDs (EMP-1234, ID#4412, E10234)
  {
    category: 'Employee Name / ID',
    regex: /\b(?:EMP|EID|ID)[-#]?\d{3,6}\b/gi,
    replacement: '[EMPLOYEE_01]',
  },
  // Gender pronouns & Indian workplace honorifics
  {
    category: 'Gender Pronoun / Honorific',
    regex: /\b(?:he|she|him|her|his|hers|himself|herself|sir|ma['’]?am|madam|mr\.?|mrs\.?|ms\.)\b/gi,
    replacement: '[THEY/THEM]',
  },
];

// Common proper names that might appear inside third-party comments without being listed in rater rows
const COMMON_EXTRA_NAME_REGEX =
  /\b(?:Vikram|Suresh|Ramesh|Neha|Kavita|Deepak|Rajesh|Amit|Sneha|Arjun|Pooja|Nikhil|Siddharth|Ananya|Karthik|Pradeep|Sunita|Manish|Divya|Rakesh|Swati|Gaurav|Shruti|Varun|Tanvi|Abhishek|Nandini)\b/g;

export function runPrivacyShield(
  context: EmployeeContext,
  entries: FeedbackEntry[]
): PrivacyShieldResult {
  const employeeToken = '[EMPLOYEE_01]';
  const categoryCounts = EMPTY_CATEGORY_COUNTS();
  const redactions: RedactionRecord[] = [];
  let redactionSeq = 0;

  // Count raw groups
  const groupCountsRaw: Record<RaterGroup, number> = {
    Self: 0,
    Manager: 0,
    Peer: 0,
    'Direct Report': 0,
  };
  for (const entry of entries) {
    groupCountsRaw[entry.raterGroup] += 1;
  }

  // k-Anonymity <3 rule for Peer and Direct Report
  const peerNeedsRollup = groupCountsRaw.Peer > 0 && groupCountsRaw.Peer < 3;
  const reportNeedsRollup =
    groupCountsRaw['Direct Report'] > 0 && groupCountsRaw['Direct Report'] < 3;
  const kAnonymityActive = peerNeedsRollup || reportNeedsRollup;

  const combinedCount = groupCountsRaw.Peer + groupCountsRaw['Direct Report'];
  let kAnonymitySummary: string | null = null;
  let lowSampleWarning: string | null = null;

  if (kAnonymityActive) {
    const triggers: string[] = [];
    if (peerNeedsRollup) triggers.push(`Peer (n=${groupCountsRaw.Peer})`);
    if (reportNeedsRollup) triggers.push(`Direct Report (n=${groupCountsRaw['Direct Report']})`);
    kAnonymitySummary = `${triggers.join(' & ')} below k=3 threshold — pooled with Peer/Direct Report responses into [COMBINED_COLLEAGUES] (n=${combinedCount}) to prevent rater de-anonymization.`;
    if (combinedCount < 3) {
      lowSampleWarning = `Combined colleague pool still has fewer than 3 raters (n=${combinedCount}). Add additional raters before sharing group-level themes.`;
    }
  }

  // Assign deterministic anonymized tokens to every rater row
  const groupCounters: Record<MaskedRaterGroup, number> = {
    Self: 0,
    Manager: 0,
    Peer: 0,
    'Direct Report': 0,
    'Combined Colleagues': 0,
  };

  const entryTokenMap = new Map<string, { token: string; effectiveGroup: MaskedRaterGroup; rolledUp: boolean }>();
  const raterNameToToken = new Map<string, string>();

  for (const entry of entries) {
    const isPooled =
      kAnonymityActive &&
      (entry.raterGroup === 'Peer' || entry.raterGroup === 'Direct Report');
    const effectiveGroup: MaskedRaterGroup = isPooled
      ? 'Combined Colleagues'
      : entry.raterGroup;
    const idx = groupCounters[effectiveGroup];
    groupCounters[effectiveGroup] += 1;

    let token = '';
    if (effectiveGroup === 'Self') {
      token = '[SELF_01]';
    } else if (effectiveGroup === 'Manager') {
      token = `[MANAGER_${String(idx + 1).padStart(2, '0')}]`;
    } else if (effectiveGroup === 'Peer') {
      token = `[PEER_${letterSuffix(idx)}]`;
    } else if (effectiveGroup === 'Direct Report') {
      token = `[REPORT_${letterSuffix(idx)}]`;
    } else {
      token = `[COMBINED_COLLEAGUES_${letterSuffix(idx)}]`;
    }

    entryTokenMap.set(entry.id, { token, effectiveGroup, rolledUp: isPooled });

    const cleanName = entry.raterName.trim();
    if (cleanName.length >= 2) {
      raterNameToToken.set(cleanName.toLowerCase(), token);
      const firstPart = cleanName.split(/\s+/)[0];
      if (firstPart && firstPart.length >= 3) {
        raterNameToToken.set(firstPart.toLowerCase(), token);
      }
    }
    if (entry.raterId.trim().length >= 3) {
      raterNameToToken.set(entry.raterId.trim().toLowerCase(), token);
    }
  }

  // Build employee name variants to scrub
  const employeeTerms: string[] = [];
  if (context.employeeName.trim()) {
    employeeTerms.push(context.employeeName.trim());
    const parts = context.employeeName
      .trim()
      .split(/\s+/)
      .filter((p) => p.length >= 3);
    for (const p of parts) {
      if (!employeeTerms.includes(p)) employeeTerms.push(p);
    }
  }
  if (context.employeeId.trim()) {
    employeeTerms.push(context.employeeId.trim());
  }
  employeeTerms.sort((a, b) => b.length - a.length);

  // Build rater name variants sorted longest-first
  const raterTerms = Array.from(raterNameToToken.entries()).sort(
    (a, b) => b[0].length - a[0].length
  );

  // Track mentioned third-party names dynamically (e.g., [COLLEAGUE_X])
  const mentionedThirdParties = new Map<string, string>();
  let thirdPartyIdx = 0;

  const maskedEntries: MaskedFeedbackEntry[] = entries.map((entry) => {
    const meta = entryTokenMap.get(entry.id)!;
    let text = entry.comment;
    let entryRedactions = 0;

    const record = (
      category: RedactionCategory,
      originalSnippet: string,
      replacementToken: string
    ) => {
      redactionSeq += 1;
      entryRedactions += 1;
      categoryCounts[category] += 1;
      redactions.push({
        id: `red-${redactionSeq}`,
        feedbackId: entry.id,
        raterToken: meta.token,
        category,
        originalSnippet,
        replacementToken,
      });
    };

    // Record explicit rater identity tokenization if present in structured fields
    if (entry.raterName.trim() && entry.raterGroup !== 'Self') {
      record('Rater Name / ID', entry.raterName.trim(), meta.token);
    }

    // 1. Scrub Email & Phone FIRST so name-containing emails (e.g. rohan.deshmukh@company.in) redact cleanly
    for (const rule of STATIC_RULES.slice(0, 2)) {
      rule.regex.lastIndex = 0;
      text = text.replace(rule.regex, (match) => {
        record(rule.category, match, rule.replacement);
        return rule.replacement;
      });
    }

    // 2. Scrub Employee Name & ID mentions inside comments (longest match first)
    for (const term of employeeTerms) {
      const rx = new RegExp(`\\b${escapeRegExp(term)}\\b`, 'gi');
      text = text.replace(rx, (match) => {
        record('Employee Name / ID', match, employeeToken);
        return employeeToken;
      });
    }

    // 3. Scrub known Rater Names / IDs mentioned inside comments
    for (const [term, token] of raterTerms) {
      // Skip if identical to employee term already scrubbed
      if (employeeTerms.some((e) => e.toLowerCase() === term)) continue;
      const rx = new RegExp(`\\b${escapeRegExp(term)}\\b`, 'gi');
      text = text.replace(rx, (match) => {
        record('Rater Name / ID', match, token);
        return token;
      });
    }

    // 4. Apply remaining structured PII rules (comp, medical, institutes, age, IDs, pronouns)
    for (const rule of STATIC_RULES.slice(2)) {
      rule.regex.lastIndex = 0;
      text = text.replace(rule.regex, (match) => {
        record(rule.category, match, rule.replacement);
        return rule.replacement;
      });
    }

    // 4. Scrub additional named colleagues mentioned inside comments (e.g. POSH/incident witnesses or subjects)
    COMMON_EXTRA_NAME_REGEX.lastIndex = 0;
    text = text.replace(COMMON_EXTRA_NAME_REGEX, (match) => {
      const key = match.toLowerCase();
      let token = mentionedThirdParties.get(key);
      if (!token) {
        token = `[COLLEAGUE_${letterSuffix(thirdPartyIdx)}]`;
        thirdPartyIdx += 1;
        mentionedThirdParties.set(key, token);
      }
      record('Rater Name / ID', match, token);
      return token;
    });

    // Clean up redundant adjacent tokens like "[EMPLOYEE_01] [THEY/THEM]" from "Rohan sir"
    text = text.replace(/\[EMPLOYEE_01\]\s+\[THEY\/THEM\]/g, '[EMPLOYEE_01]');

    return {
      id: entry.id,
      raterToken: meta.token,
      originalGroup: entry.raterGroup,
      effectiveGroup: meta.effectiveGroup,
      kAnonymityRolledUp: meta.rolledUp,
      rating: entry.rating,
      maskedComment: text,
      redactionCount: entryRedactions,
    };
  });

  // Also record explicit subject name/ID redaction in header context
  if (context.employeeName.trim()) {
    redactionSeq += 1;
    categoryCounts['Employee Name / ID'] += 1;
    redactions.unshift({
      id: `red-${redactionSeq}`,
      feedbackId: 'profile',
      raterToken: 'PROFILE',
      category: 'Employee Name / ID',
      originalSnippet: `${context.employeeName.trim()}${context.employeeId ? ` (${context.employeeId.trim()})` : ''}`,
      replacementToken: employeeToken,
    });
  }

  return {
    employeeToken,
    roleTitle: context.roleTitle || 'People Manager',
    department: context.department || 'General Operations',
    companyContext: context.companyContext || 'Mid-Sized Indian Enterprise',
    reviewCycle: context.reviewCycle || 'H2 FY 2025-26',
    maskedEntries,
    redactions,
    categoryCounts,
    totalRedactions: redactions.length,
    kAnonymityActive,
    kAnonymitySummary,
    groupCountsRaw,
    groupCountsEffective: groupCounters,
    lowSampleWarning,
  };
}

/**
 * Defense-in-depth server-side scrubber applied right before calling Gemini.
 * Guarantees no raw email, phone, salary, medical phrase, institute, or pronoun leaks even on direct API calls.
 */
export function enforceServerPrivacyScrub(text: string): { cleaned: string; serverRedactions: number } {
  let cleaned = text;
  let serverRedactions = 0;

  for (const rule of STATIC_RULES) {
    rule.regex.lastIndex = 0;
    cleaned = cleaned.replace(rule.regex, () => {
      serverRedactions += 1;
      return rule.replacement;
    });
  }

  return { cleaned, serverRedactions };
}
