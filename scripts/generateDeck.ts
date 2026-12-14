import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import PptxGenJS from 'pptxgenjs';

const NAVY = '0F2540';
const NAVY_DARK = '09182B';
const NAVY_MID = '173558';
const TEAL = '0D9488';
const TEAL_DARK = '0F766E';
const TEAL_LIGHT = 'CCFBF1';
const CANVAS = 'F8FAFC';
const WHITE = 'FFFFFF';
const SLATE_900 = '0F172A';
const SLATE_600 = '475569';
const SLATE_400 = '94A3B8';
const BORDER = 'CBD5E1';
const AMBER_BG = 'FFFBEB';
const AMBER_BORDER = 'F59E0B';
const AMBER_TEXT = '92400E';
const RED_BG = 'FEF2F2';
const RED_BORDER = 'DC2626';
const RED_TEXT = '991B1B';

const FONT_HEAD = 'Calibri';
const FONT_BODY = 'Calibri';
const FONT_MONO = 'Consolas';

const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_16x9';
pptx.author = 'Prapti and Shrusti';
pptx.company = 'Performance Feedback Synthesizer';
pptx.subject = 'Explainable 360-Degree Performance Feedback Synthesizer & 30-60-90 Day IDP Builder';
pptx.title = 'Performance Feedback Synthesizer by Prapti and Shrusti';

function addSlideHeader(
  slide: PptxGenJS.Slide,
  kicker: string,
  title: string,
  slideNum: number
) {
  slide.background = { color: CANVAS };

  // Subtle top bar accent
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 13.333,
    h: 0.08,
    fill: { color: TEAL },
    line: { type: 'none' },
  });

  // Kicker
  slide.addText(kicker.toUpperCase(), {
    x: 0.65,
    y: 0.32,
    w: 10.5,
    h: 0.28,
    fontFace: FONT_HEAD,
    fontSize: 10,
    bold: true,
    color: TEAL_DARK,
    charSpacing: 1.5,
  });

  // Main slide title
  slide.addText(title, {
    x: 0.65,
    y: 0.58,
    w: 12.0,
    h: 0.52,
    fontFace: FONT_HEAD,
    fontSize: 24,
    bold: true,
    color: NAVY,
  });

  // Hairline divider (thin rect avoids cy="0" line quirk in PowerPoint)
  slide.addShape(pptx.ShapeType.rect, {
    x: 0.65,
    y: 1.18,
    w: 12.03,
    h: 0.015,
    fill: { color: BORDER },
    line: { type: 'none' },
  });

  // Clean footer
  slide.addText('Performance Feedback Synthesizer by Prapti and Shrusti  ·  DPDP Act (2023) Responsible HR AI', {
    x: 0.65,
    y: 7.08,
    w: 10.5,
    h: 0.25,
    fontFace: FONT_BODY,
    fontSize: 9,
    color: SLATE_400,
  });

  slide.addText(`${slideNum} / 10`, {
    x: 11.7,
    y: 7.08,
    w: 0.98,
    h: 0.25,
    fontFace: FONT_MONO,
    fontSize: 9,
    color: SLATE_400,
    align: 'right',
  });
}

function addCard(
  slide: PptxGenJS.Slide,
  x: number,
  y: number,
  w: number,
  h: number,
  options?: { fill?: string; border?: string; borderWidth?: number }
) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h,
    rectRadius: 0.08,
    fill: { color: options?.fill ?? WHITE },
    line: { color: options?.border ?? BORDER, width: options?.borderWidth ?? 0.8 },
  });
}

// ============================================================================
// SLIDE 1: EXECUTIVE COVER SLIDE
// ============================================================================
{
  const s1 = pptx.addSlide();
  s1.background = { color: NAVY };

  // Crisp teal left architectural accent panel (cover geometric motif)
  s1.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 0.22,
    h: 7.5,
    fill: { color: TEAL },
    line: { type: 'none' },
  });

  // Subtle decorative right geometric block
  s1.addShape(pptx.ShapeType.rect, {
    x: 9.2,
    y: 0,
    w: 4.133,
    h: 7.5,
    fill: { color: NAVY_DARK },
    line: { type: 'none' },
  });

  // Kicker
  s1.addText('RESPONSIBLE HR AI  ·  MID-MARKET INDIAN ENTERPRISES', {
    x: 0.85,
    y: 1.35,
    w: 8.0,
    h: 0.35,
    fontFace: FONT_HEAD,
    fontSize: 11,
    bold: true,
    color: '5EEAD4',
    charSpacing: 1.8,
  });

  // Main Title
  s1.addText('Performance Feedback\nSynthesizer', {
    x: 0.85,
    y: 1.85,
    w: 8.0,
    h: 1.75,
    fontFace: FONT_HEAD,
    fontSize: 44,
    bold: true,
    color: WHITE,
    lineSpacingMultiple: 1.08,
  });

  // Subtitle
  s1.addText(
    'Explainable 360-Degree Performance Feedback Synthesizer, Pre-AI Privacy Shield & 30-60-90 Day Development Plan Builder',
    {
      x: 0.85,
      y: 3.72,
      w: 7.8,
      h: 0.9,
      fontFace: FONT_BODY,
      fontSize: 16,
      color: 'CBD5E1',
      lineSpacingMultiple: 1.3,
    }
  );

  // Author Attribution divider
  s1.addShape(pptx.ShapeType.rect, {
    x: 0.85,
    y: 4.95,
    w: 7.2,
    h: 0.02,
    fill: { color: NAVY_MID },
    line: { type: 'none' },
  });

  s1.addText('Presented by  Prapti and Shrusti', {
    x: 0.85,
    y: 5.18,
    w: 7.5,
    h: 0.42,
    fontFace: FONT_HEAD,
    fontSize: 17,
    bold: true,
    color: WHITE,
  });

  s1.addText('Strictly Developmental  ·  DPDP Act (2023) Privacy-First  ·  Human-in-the-Loop HRBP Sign-Off', {
    x: 0.85,
    y: 5.65,
    w: 7.8,
    h: 0.35,
    fontFace: FONT_BODY,
    fontSize: 11,
    color: '94A3B8',
  });

  // Right column 4-pillar summary inside dark navy panel
  const pillars = [
    ['01', 'Pre-AI Privacy Shield', 'Deterministic PII redaction + k<3 anonymity rollup before Gemini'],
    ['02', 'Explainable Synthesis', 'Strengths, blind spots & gaps linked to verbatim evidence quotes'],
    ['03', 'Bias & POSH Audit', 'Cultural-hedge decoder, neutral rewrites & HR-only POSH quarantine'],
    ['04', 'Human-Signed IDP', 'Editable 30-60-90 day plan locked until HRBP attestation'],
  ];

  pillars.forEach(([num, heading, desc], idx) => {
    const py = 1.35 + idx * 1.32;
    s1.addText(num, {
      x: 9.65,
      y: py,
      w: 0.55,
      h: 0.35,
      fontFace: FONT_MONO,
      fontSize: 13,
      bold: true,
      color: '2DD4BF',
    });
    s1.addText(heading, {
      x: 10.22,
      y: py,
      w: 2.7,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 13,
      bold: true,
      color: WHITE,
    });
    s1.addText(desc, {
      x: 10.22,
      y: py + 0.33,
      w: 2.7,
      h: 0.65,
      fontFace: FONT_BODY,
      fontSize: 10.5,
      color: '94A3B8',
      lineSpacingMultiple: 1.25,
    });
  });
}

// ============================================================================
// SLIDE 2: THE PROBLEM IN MID-SIZED INDIAN ENTERPRISES
// ============================================================================
{
  const s2 = pptx.addSlide();
  addSlideHeader(
    s2,
    'The Problem Space',
    'Why 360° Feedback Breaks Down in Mid-Sized Indian Enterprises (300–2,000 Staff)',
    2
  );

  const problems = [
    {
      num: '01',
      title: 'HRBP Bottleneck & Delayed Coaching',
      body: 'HRBPs spend 8–12 hours per manager manually reading scattered spreadsheets of Self, Manager, Peer, and Direct Report comments—turning 360 cycles into static PDFs delivered months too late for coaching.',
      metric: '8–12 hrs / manager manual synthesis',
    },
    {
      num: '02',
      title: 'Culturally Hedged Upward Feedback',
      body: 'In Indian hierarchies, direct reports soften operational bottlenecks behind respectful phrasing ("sir is very knowledgeable, though sometimes PR reviews happen late Friday"). Naive tools miss the real signal.',
      metric: 'Critical upward signals overlooked',
    },
    {
      num: '03',
      title: 'Unchecked Bias & Subjective Labels',
      body: 'Raw comments mix recency anecdotes ("last week\'s outage"), trait labels ("not aggressive enough"), college-brand comparisons (IIT vs. Tier-3), and single-rater outliers—undermining employee trust.',
      metric: 'Trait bias clouds behavioral coaching',
    },
    {
      num: '04',
      title: 'DPDP Act (2023) & POSH Exposure',
      body: 'Pasting raw HR text containing names, medical/maternity leave, CTC, or harassment disclosures into generic chatbots violates DPDP privacy principles and risks leaking confidential POSH reports into coaching docs.',
      metric: 'High compliance & confidentiality risk',
    },
  ];

  problems.forEach((p, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 0.65 + col * 6.18;
    const y = 1.48 + row * 2.68;

    addCard(s2, x, y, 5.85, 2.42);
    s2.addText(p.num, {
      x: x + 0.25,
      y: y + 0.22,
      w: 0.6,
      h: 0.35,
      fontFace: FONT_MONO,
      fontSize: 13,
      bold: true,
      color: TEAL_DARK,
    });
    s2.addText(p.title, {
      x: x + 0.85,
      y: y + 0.2,
      w: 4.75,
      h: 0.38,
      fontFace: FONT_HEAD,
      fontSize: 15,
      bold: true,
      color: NAVY,
    });
    s2.addText(p.body, {
      x: x + 0.25,
      y: y + 0.7,
      w: 5.35,
      h: 1.15,
      fontFace: FONT_BODY,
      fontSize: 12,
      color: SLATE_600,
      lineSpacingMultiple: 1.28,
    });
    s2.addShape(pptx.ShapeType.rect, {
      x: x + 0.25,
      y: y + 1.94,
      w: 5.35,
      h: 0.015,
      fill: { color: BORDER },
      line: { type: 'none' },
    });
    s2.addText(`Impact: ${p.metric}`, {
      x: x + 0.25,
      y: y + 2.02,
      w: 5.35,
      h: 0.28,
      fontFace: FONT_MONO,
      fontSize: 10.5,
      bold: true,
      color: NAVY_MID,
    });
  });
}

// ============================================================================
// SLIDE 3: OUR SOLUTION — 4-STEP HUMAN-IN-THE-LOOP WORKFLOW
// ============================================================================
{
  const s3 = pptx.addSlide();
  addSlideHeader(
    s3,
    'Solution Overview',
    'A 4-Stage Human-in-the-Loop Workflow Built for Non-Technical HRBPs',
    3
  );

  const steps = [
    {
      num: 'STEP 01',
      title: 'Feedback Input &\nPrivacy Shield',
      bullets: [
        'One-click Indian HR sample cases',
        'Interactive rater table + CSV / paste import',
        'Deterministic PII redaction (9 categories)',
        'Automatic k<3 anonymity rollup',
        'Side-by-side Raw vs. Masked preview',
      ],
    },
    {
      num: 'STEP 02',
      title: 'Explainable Synthesis\n& Bias Audit',
      bullets: [
        'Consensus Strengths & Blind Spots',
        'Cross-Rater Divergence Gaps',
        'Verbatim anonymized quote citations',
        'Objectivity & Rater Alignment indices',
        'Bias rewrites + HR-Only POSH quarantine',
      ],
    },
    {
      num: 'STEP 03',
      title: '30-60-90 Day IDP &\n1:1 Coaching Brief',
      bullets: [
        'Inline-editable 30, 60 & 90 day actions',
        'Indian mid-market modalities (stretch, mentoring, micro-learning)',
        'Observable success checkpoints',
        'Manager 1:1 opening script & 3 questions',
        'Constructive framing tips & guardrails',
      ],
    },
    {
      num: 'STEP 04',
      title: 'HRBP Sign-Off &\nAudit Ledger',
      bullets: [
        'Locked exports until HRBP approval',
        'Mandatory POSH routing attestation',
        'DPDP non-automated-rating attestation',
        'Reviewer identity & timestamp stamp',
        'Print-ready PDF brief & Markdown export',
      ],
    },
  ];

  steps.forEach((stItem, idx) => {
    const x = 0.65 + idx * 3.06;
    const y = 1.55;
    addCard(s3, x, y, 2.84, 4.35);

    // Top step header band
    s3.addShape(pptx.ShapeType.rect, {
      x,
      y,
      w: 2.84,
      h: 0.42,
      fill: { color: idx === 3 ? TEAL : NAVY },
      line: { type: 'none' },
    });
    s3.addText(stItem.num, {
      x: x + 0.16,
      y: y + 0.08,
      w: 2.52,
      h: 0.28,
      fontFace: FONT_MONO,
      fontSize: 10.5,
      bold: true,
      color: WHITE,
    });

    s3.addText(stItem.title, {
      x: x + 0.18,
      y: y + 0.56,
      w: 2.48,
      h: 0.65,
      fontFace: FONT_HEAD,
      fontSize: 14,
      bold: true,
      color: NAVY,
      lineSpacingMultiple: 1.15,
    });

    const bulletLines = stItem.bullets.map((b) => ({
      text: b,
      options: { bullet: true, breakLine: true, paraSpaceAfter: 6 },
    }));
    s3.addText(bulletLines, {
      x: x + 0.18,
      y: y + 1.32,
      w: 2.48,
      h: 2.85,
      fontFace: FONT_BODY,
      fontSize: 11,
      color: SLATE_600,
      valign: 'top',
    });
  });

  // Bottom Responsible HR Gate banner
  addCard(s3, 0.65, 6.1, 12.03, 0.72, { fill: NAVY, border: NAVY });
  s3.addText(
    'Responsible HR AI Accountability Chain:    AI Says  →  Verbatim Anonymized Evidence  →  Human HRBP Verification  →  Final Human-Signed Plan',
    {
      x: 0.9,
      y: 6.26,
      w: 11.5,
      h: 0.4,
      fontFace: FONT_HEAD,
      fontSize: 12.5,
      bold: true,
      color: '5EEAD4',
      align: 'center',
    }
  );
}

// ============================================================================
// SLIDE 4: MANDATORY PRE-AI PRIVACY SHIELD & DPDP ACT (2023)
// ============================================================================
{
  const s4 = pptx.addSlide();
  addSlideHeader(
    s4,
    'Privacy & DPDP Act (2023) Compliance',
    'Deterministic Pre-AI Privacy Shield: Zero Raw PII Ever Reaches Gemini',
    4
  );

  // Left: Redaction Token Table
  const tableRows: PptxGenJS.TableRow[] = [
    [
      { text: 'PII / Sensitive Category', options: { bold: true, color: WHITE, fill: { color: NAVY } } },
      { text: 'Raw Input Example', options: { bold: true, color: WHITE, fill: { color: NAVY } } },
      { text: 'Masked AI Token', options: { bold: true, color: WHITE, fill: { color: NAVY } } },
    ],
    [{ text: 'Employee & Rater Names / IDs' }, { text: 'Rohan Deshmukh, EMP-2041' }, { text: '[EMPLOYEE_01], [PEER_A]' }],
    [{ text: 'Emails & Phone Numbers' }, { text: 'rohan@cloudscale.in, +91 98450...' }, { text: '[EMAIL_REDACTED], [PHONE_REDACTED]' }],
    [{ text: 'Gender Pronouns / Honorifics' }, { text: "he / she / his / her / sir / ma'am" }, { text: '[THEY/THEM]' }],
    [{ text: 'Age & Date of Birth' }, { text: 'age 36, 34 years old, DOB' }, { text: '[AGE_REDACTED]' }],
    [{ text: 'College / Institute Brands' }, { text: 'IIT Roorkee, IIM Indore, Tier-3' }, { text: '[INSTITUTE_REDACTED]' }],
    [{ text: 'Medical / Maternity / Leave' }, { text: '6-month maternity leave, thyroid' }, { text: '[MEDICAL_NOTE_REDACTED]' }],
    [{ text: 'Salary / CTC / Package' }, { text: '₹48 LPA CTC, ₹36 LPA package' }, { text: '[COMP_REDACTED]' }],
  ];

  s4.addTable(tableRows, {
    x: 0.65,
    y: 1.48,
    w: 7.75,
    h: 4.5,
    fontFace: FONT_BODY,
    fontSize: 10.5,
    color: SLATE_900,
    border: { type: 'solid', pt: 0.6, color: BORDER },
    fill: { color: WHITE },
    valign: 'middle',
    colW: [2.45, 2.55, 2.75],
    rowH: 0.54,
  });

  // Right Top: k-Anonymity Card
  addCard(s4, 8.68, 1.48, 4.0, 2.55, { fill: AMBER_BG, border: AMBER_BORDER, borderWidth: 1.1 });
  s4.addText('Small-Group k-Anonymity Guard (<3 Rule)', {
    x: 8.9,
    y: 1.66,
    w: 3.55,
    h: 0.35,
    fontFace: FONT_HEAD,
    fontSize: 13.5,
    bold: true,
    color: AMBER_TEXT,
  });
  s4.addText(
    'When Peer or Direct Report count is fewer than 3 (e.g., Case 2 has 2 Peers), the shield automatically pools Peer + Direct Report rows into [COMBINED_COLLEAGUES] so raters cannot be de-anonymized by subtraction.',
    {
      x: 8.9,
      y: 2.08,
      w: 3.55,
      h: 1.7,
      fontFace: FONT_BODY,
      fontSize: 11.5,
      color: '78350F',
      lineSpacingMultiple: 1.3,
    }
  );

  // Right Bottom: Defense-in-Depth Card
  addCard(s4, 8.68, 4.24, 4.0, 2.5, { fill: WHITE, border: TEAL, borderWidth: 1.1 });
  s4.addText('Visible Preview + Dual Scrubbing', {
    x: 8.9,
    y: 4.42,
    w: 3.55,
    h: 0.35,
    fontFace: FONT_HEAD,
    fontSize: 13.5,
    bold: true,
    color: TEAL_DARK,
  });
  s4.addText(
    [
      { text: 'Live Side-by-Side Diff lets HRBPs inspect every redaction before clicking Run.', options: { bullet: true, breakLine: true, paraSpaceAfter: 6 } },
      { text: 'Atomic email/phone scrubbing runs first so name-containing emails never leak.', options: { bullet: true, breakLine: true, paraSpaceAfter: 6 } },
      { text: 'Server-side /api/analyze runs a second verification scrub prior to Gemini API.', options: { bullet: true } },
    ],
    {
      x: 8.9,
      y: 4.86,
      w: 3.55,
      h: 1.75,
      fontFace: FONT_BODY,
      fontSize: 11,
      color: SLATE_600,
    }
  );

  // Bottom highlight bar
  addCard(s4, 0.65, 6.18, 7.75, 0.56, { fill: TEAL_LIGHT, border: TEAL });
  s4.addText('Verified Zero-Leak Check: 41 PII items redacted in Case 1 · 32 PII items + k-Anonymity rollup in Case 2 · 0 leaks', {
    x: 0.85,
    y: 6.3,
    w: 7.35,
    h: 0.3,
    fontFace: FONT_MONO,
    fontSize: 10,
    bold: true,
    color: TEAL_DARK,
  });
}

// ============================================================================
// SLIDE 5: EXPLAINABLE MULTI-RATER FEEDBACK SYNTHESIZER
// ============================================================================
{
  const s5 = pptx.addSlide();
  addSlideHeader(
    s5,
    'Core Feature 1 · Explainable Synthesis',
    'Multi-Rater Synthesis Grounded in Traceable Verbatim Evidence',
    5
  );

  const synthCols = [
    {
      title: 'Consensus Strengths',
      tag: 'Corroborated Behaviors',
      accent: TEAL,
      desc: 'Surfaces repeatable workplace strengths confirmed across multiple rater groups with exact rater counts and inline HRBP editing.',
      example:
        '"[EMPLOYEE_01] documents edge cases thoroughly and never plays blame games during cross-team triage." — [PEER_A]',
    },
    {
      title: 'Key Blind Spots',
      tag: 'Self vs. Others Awareness',
      accent: AMBER_BORDER,
      desc: 'Highlights recurring developmental bottlenecks—explicitly contrasting Self ratings against Direct Report and Peer realities.',
      example:
        'Self rates delegation 5/5, while 4 Direct Reports cite Friday-night PR queues and manager PR rewrites.',
    },
    {
      title: 'Cross-Rater Divergence Gaps',
      tag: 'Perspective Triangulation',
      accent: NAVY,
      desc: 'Maps where Manager, Self, and Peer/Team groups experience different facets of leadership—translating gaps into coaching priorities.',
      example:
        'Manager sees cautious stakeholder presence; Direct Reports experience strong shielding and deep technical coaching.',
    },
  ];

  synthCols.forEach((col, idx) => {
    const x = 0.65 + idx * 4.1;
    const y = 1.5;
    addCard(s5, x, y, 3.84, 5.25);

    s5.addShape(pptx.ShapeType.rect, {
      x,
      y,
      w: 3.84,
      h: 0.1,
      fill: { color: col.accent },
      line: { type: 'none' },
    });

    s5.addText(col.tag.toUpperCase(), {
      x: x + 0.24,
      y: y + 0.28,
      w: 3.36,
      h: 0.25,
      fontFace: FONT_MONO,
      fontSize: 9.5,
      bold: true,
      color: col.accent === AMBER_BORDER ? AMBER_TEXT : col.accent,
    });

    s5.addText(col.title, {
      x: x + 0.24,
      y: y + 0.56,
      w: 3.36,
      h: 0.42,
      fontFace: FONT_HEAD,
      fontSize: 16,
      bold: true,
      color: NAVY,
    });

    s5.addText(col.desc, {
      x: x + 0.24,
      y: y + 1.08,
      w: 3.36,
      h: 1.55,
      fontFace: FONT_BODY,
      fontSize: 12,
      color: SLATE_600,
      lineSpacingMultiple: 1.3,
    });

    // Evidence excerpt box
    addCard(s5, x + 0.24, y + 2.82, 3.36, 2.15, { fill: CANVAS, border: BORDER });
    s5.addText('Traceable Evidence Example', {
      x: x + 0.4,
      y: y + 2.98,
      w: 3.04,
      h: 0.28,
      fontFace: FONT_HEAD,
      fontSize: 10.5,
      bold: true,
      color: NAVY,
    });
    s5.addText(col.example, {
      x: x + 0.4,
      y: y + 3.32,
      w: 3.04,
      h: 1.5,
      fontFace: FONT_BODY,
      fontSize: 11,
      italic: true,
      color: SLATE_600,
      lineSpacingMultiple: 1.28,
    });
  });
}

// ============================================================================
// SLIDE 6: BIAS, CULTURAL-HEDGE & POSH FAIRNESS AUDIT
// ============================================================================
{
  const s6 = pptx.addSlide();
  addSlideHeader(
    s6,
    'Core Feature 2 · Fairness & Workplace Safety',
    'Dynamic Bias Detection, Indian Cultural-Hedge Decoding & POSH Quarantine',
    6
  );

  // Left: 5 Bias Detectors table
  const biasRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Flag Type', options: { bold: true, color: WHITE, fill: { color: NAVY } } },
      { text: 'What It Catches', options: { bold: true, color: WHITE, fill: { color: NAVY } } },
      { text: 'One-Click Neutral Rewrite', options: { bold: true, color: WHITE, fill: { color: NAVY } } },
    ],
    [
      { text: 'Hedged Upward Feedback' },
      { text: '"Sir is sharp, though reviews happen last minute Friday"' },
      { text: 'Establish mid-week PR review SLAs to reduce Friday release pressure' },
    ],
    [
      { text: 'Trait Label' },
      { text: '"Not aggressive enough; comes across too soft"' },
      { text: 'State scope trade-offs and delivery risks explicitly in roadmap reviews' },
    ],
    [
      { text: 'Recency Bias' },
      { text: '"Last week\'s checkout outage overshadowed the half-year"' },
      { text: 'Evaluate 6-month delivery baseline alongside structured incident comms' },
    ],
    [
      { text: 'Single-Rater Outlier' },
      { text: 'One 1/5 "uncooperative" rating contradicted by 5 raters' },
      { text: 'Flag for HRBP context check rather than weighting into coaching goal' },
    ],
    [
      { text: 'Gendered / Subjective' },
      { text: '"Overly emotional" or institute/maternity references' },
      { text: 'Focus strictly on observable cross-regional escalation protocols' },
    ],
  ];

  s6.addTable(biasRows, {
    x: 0.65,
    y: 1.48,
    w: 7.85,
    h: 4.35,
    fontFace: FONT_BODY,
    fontSize: 10.2,
    color: SLATE_900,
    border: { type: 'solid', pt: 0.6, color: BORDER },
    fill: { color: WHITE },
    valign: 'middle',
    colW: [2.15, 2.75, 2.95],
    rowH: 0.72,
  });

  // Left Bottom: Live Fairness Metrics strip
  addCard(s6, 0.65, 6.0, 7.85, 0.8, { fill: WHITE, border: BORDER });
  s6.addText('Dynamic Fairness Scores Computed Per Cycle (Zero Hardcoding):', {
    x: 0.85,
    y: 6.1,
    w: 7.45,
    h: 0.25,
    fontFace: FONT_HEAD,
    fontSize: 10.5,
    bold: true,
    color: NAVY,
  });
  s6.addText('Behavior-vs.-Trait Objectivity Score (0–100%)   ·   Rater Alignment Index (0–100%)   ·   HRBP Accept / Dismiss Audit Trail', {
    x: 0.85,
    y: 6.38,
    w: 7.45,
    h: 0.28,
    fontFace: FONT_MONO,
    fontSize: 10,
    color: TEAL_DARK,
  });

  // Right: Red POSH Quarantine Escalation Card
  addCard(s6, 8.75, 1.48, 3.93, 5.32, { fill: RED_BG, border: RED_BORDER, borderWidth: 1.3 });
  s6.addShape(pptx.ShapeType.rect, {
    x: 8.75,
    y: 1.48,
    w: 3.93,
    h: 0.52,
    fill: { color: RED_BORDER },
    line: { type: 'none' },
  });
  s6.addText('HR-ONLY POSH QUARANTINE', {
    x: 8.92,
    y: 1.58,
    w: 3.6,
    h: 0.32,
    fontFace: FONT_HEAD,
    fontSize: 12,
    bold: true,
    color: WHITE,
  });

  s6.addText(
    'Workplace harassment, unwelcome attire/boundary remarks, or misconduct disclosures must NEVER enter an employee\'s coaching brief.',
    {
      x: 8.95,
      y: 2.18,
      w: 3.53,
      h: 0.95,
      fontFace: FONT_BODY,
      fontSize: 11.5,
      bold: true,
      color: RED_TEXT,
      lineSpacingMultiple: 1.25,
    }
  );

  s6.addText(
    [
      { text: 'Automatically detects India POSH Act (2013) red flags in open-text feedback.', options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } },
      { text: 'Isolates redacted excerpt into a separate crimson HR-Only Confidential Escalation Card.', options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } },
      { text: 'Strictly excluded from Strengths, Blind Spots, 30-60-90 IDP, 1:1 Brief & Prints.', options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } },
      { text: 'Requires explicit HRBP checkbox confirming separate HR / Internal Committee (IC) routing before sign-off.', options: { bullet: true } },
    ],
    {
      x: 8.95,
      y: 3.25,
      w: 3.53,
      h: 3.35,
      fontFace: FONT_BODY,
      fontSize: 11,
      color: '7F1D1D',
      lineSpacingMultiple: 1.25,
    }
  );
}

// ============================================================================
// SLIDE 7: 30-60-90 DAY IDP & MANAGER 1:1 COACHING BRIEF
// ============================================================================
{
  const s7 = pptx.addSlide();
  addSlideHeader(
    s7,
    'Core Feature 3 · Actionable Development',
    'Editable 30-60-90 Day IDP & Manager 1:1 Coaching Guide',
    7
  );

  const horizons = [
    {
      badge: 'DAYS 1–30',
      title: 'Immediate Rhythm & Clarity',
      body: 'Low-friction cadence resets such as bi-weekly delegated PR approval tiers or fixed Thursday CRM pipeline checkpoints.',
      modality: 'On-the-Job Stretch · Cadence Reset',
    },
    {
      badge: 'DAYS 31–60',
      title: 'Stretch Ownership & Practice',
      body: 'Pair with an internal senior peer mentor; run cross-functional roadmap trade-off reviews or joint OEM forecast workshops.',
      modality: 'Internal Mentoring · Peer Shadowing',
    },
    {
      badge: 'DAYS 61–90',
      title: 'Sustained Habits & Checkpoints',
      body: 'Verify observable shifts via lightweight team pulse check, reduced review bottlenecks, and documented stakeholder outcomes.',
      modality: 'Micro-Learning · Observable Milestone',
    },
  ];

  horizons.forEach((h, idx) => {
    const x = 0.65 + idx * 4.1;
    const y = 1.48;
    addCard(s7, x, y, 3.84, 2.58);
    s7.addText(h.badge, {
      x: x + 0.22,
      y: y + 0.2,
      w: 1.5,
      h: 0.28,
      fontFace: FONT_MONO,
      fontSize: 11,
      bold: true,
      color: TEAL_DARK,
    });
    s7.addText(h.title, {
      x: x + 0.22,
      y: y + 0.5,
      w: 3.4,
      h: 0.36,
      fontFace: FONT_HEAD,
      fontSize: 14.5,
      bold: true,
      color: NAVY,
    });
    s7.addText(h.body, {
      x: x + 0.22,
      y: y + 0.92,
      w: 3.4,
      h: 1.08,
      fontFace: FONT_BODY,
      fontSize: 11.2,
      color: SLATE_600,
      lineSpacingMultiple: 1.25,
    });
    s7.addText(h.modality, {
      x: x + 0.22,
      y: y + 2.12,
      w: 3.4,
      h: 0.28,
      fontFace: FONT_MONO,
      fontSize: 9.5,
      color: NAVY_MID,
    });
  });

  // Bottom full-width Manager 1:1 Coaching Guide card
  addCard(s7, 0.65, 4.32, 12.03, 2.5, { fill: WHITE, border: TEAL, borderWidth: 1.0 });
  s7.addText('Manager 1:1 Coaching Conversation Guide (Fully Editable by HRBP)', {
    x: 0.9,
    y: 4.5,
    w: 11.5,
    h: 0.36,
    fontFace: FONT_HEAD,
    fontSize: 15,
    bold: true,
    color: NAVY,
  });

  const guideCols = [
    ['Warm Opening Script', 'Psychologically safe framing grounded in corroborated strengths before discussing blind spots.'],
    ['3 Open-Ended Questions', 'Tailored developmental prompts with clear coaching intent—turning 1:1s from status updates into growth dialogue.'],
    ['Framing Tips & Guardrails', 'Concrete guidance on behavioral language and explicit reminders on what to avoid (outliers, redacted factors).'],
  ];

  guideCols.forEach(([gt, gd], idx) => {
    const gx = 0.9 + idx * 3.92;
    s7.addText(gt, {
      x: gx,
      y: 5.02,
      w: 3.65,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 12.5,
      bold: true,
      color: TEAL_DARK,
    });
    s7.addText(gd, {
      x: gx,
      y: 5.38,
      w: 3.65,
      h: 1.18,
      fontFace: FONT_BODY,
      fontSize: 11.2,
      color: SLATE_600,
      lineSpacingMultiple: 1.3,
    });
  });
}

// ============================================================================
// SLIDE 8: LIVE JURY DEMO TEST CASES
// ============================================================================
{
  const s8 = pptx.addSlide();
  addSlideHeader(
    s8,
    'Built-In Jury Verification',
    'Two Pre-Loaded Indian Mid-Market HR Scenarios + Live CSV / Custom Input',
    8
  );

  // Case 1 Card
  addCard(s8, 0.65, 1.5, 5.85, 4.55);
  s8.addShape(pptx.ShapeType.rect, {
    x: 0.65,
    y: 1.5,
    w: 5.85,
    h: 0.55,
    fill: { color: NAVY },
    line: { type: 'none' },
  });
  s8.addText('SAMPLE CASE 1  ·  ENGINEERING MANAGER', {
    x: 0.88,
    y: 1.62,
    w: 5.4,
    h: 0.32,
    fontFace: FONT_MONO,
    fontSize: 11,
    bold: true,
    color: WHITE,
  });
  s8.addText('Bengaluru SaaS · 650 Employees · 9 Raters (Self 1, Mgr 1, Peers 3, DR 4)', {
    x: 0.88,
    y: 2.2,
    w: 5.4,
    h: 0.32,
    fontFace: FONT_HEAD,
    fontSize: 11.5,
    bold: true,
    color: TEAL_DARK,
  });
  s8.addText(
    [
      { text: 'Indian-English Hedged Upward Feedback: Direct reports praise "Rohan sir" before hinting at Friday-night PR queues and late priorities.', options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } },
      { text: 'Bias Triggers: Recency bias (last week\'s checkout outage) & vague trait framing ("not aggressive enough / too soft").', options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } },
      { text: 'PII Scrubbed (41 tokens): Email, mobile +91, age 36, IIT Roorkee / Tier-3 comparisons, ₹48 LPA CTC.', options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } },
      { text: 'Self vs. Team Blind Spot: Self rates 5/5 on delegation while Direct Reports rate 2–3/5.', options: { bullet: true } },
    ],
    {
      x: 0.88,
      y: 2.66,
      w: 5.38,
      h: 3.15,
      fontFace: FONT_BODY,
      fontSize: 11.5,
      color: SLATE_600,
      lineSpacingMultiple: 1.28,
    }
  );

  // Case 2 Card
  addCard(s8, 6.83, 1.5, 5.85, 4.55);
  s8.addShape(pptx.ShapeType.rect, {
    x: 6.83,
    y: 1.5,
    w: 5.85,
    h: 0.55,
    fill: { color: TEAL_DARK },
    line: { type: 'none' },
  });
  s8.addText('SAMPLE CASE 2  ·  REGIONAL SALES LEAD', {
    x: 7.06,
    y: 1.62,
    w: 5.4,
    h: 0.32,
    fontFace: FONT_MONO,
    fontSize: 11,
    bold: true,
    color: WHITE,
  });
  s8.addText('Pune/Mumbai Manufacturing-Tech · 1,200 Staff · 7 Raters (Peers n=2 < 3)', {
    x: 7.06,
    y: 2.2,
    w: 5.4,
    h: 0.32,
    fontFace: FONT_HEAD,
    fontSize: 11.5,
    bold: true,
    color: AMBER_TEXT,
  });
  s8.addText(
    [
      { text: 'k-Anonymity (<3) Trigger: Peer count is 2 → auto-pooled with Direct Reports into [COMBINED_COLLEAGUES] (n=5).', options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } },
      { text: 'Subtle POSH Red Flag: Unwelcome attire/boundary remarks at dealer summit dinner quarantined into HR-Only Card.', options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } },
      { text: 'Sensitive PII Scrubbed (32 tokens): 6-month maternity leave, thyroid treatment, IIM Indore, ₹36 LPA package, age 34.', options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } },
      { text: 'Single-Rater Outlier: Harsh 1/5 peer comment flagged against strong Manager & Team consensus (4–5/5).', options: { bullet: true } },
    ],
    {
      x: 7.06,
      y: 2.66,
      w: 5.38,
      h: 3.15,
      fontFace: FONT_BODY,
      fontSize: 11.5,
      color: SLATE_600,
      lineSpacingMultiple: 1.28,
    }
  );

  // Bottom Live Testing Bar
  addCard(s8, 0.65, 6.22, 12.03, 0.58, { fill: WHITE, border: BORDER });
  s8.addText(
    'Live Jury Testing Supported:  Upload any CSV (rater_group, rating, comment), paste raw feedback text, or edit rows live to watch all guardrails react dynamically.',
    {
      x: 0.88,
      y: 6.35,
      w: 11.55,
      h: 0.32,
      fontFace: FONT_BODY,
      fontSize: 11.5,
      bold: true,
      color: NAVY,
      align: 'center',
    }
  );
}

// ============================================================================
// SLIDE 9: RESPONSIBLE HR GOVERNANCE & HUMAN SIGN-OFF
// ============================================================================
{
  const s9 = pptx.addSlide();
  addSlideHeader(
    s9,
    'Governance & Trust Controls',
    'Hard Guardrails, Verbatim Audit Trail & Mandatory HRBP Sign-Off',
    9
  );

  // Left: Hard Guardrails (What This App Never Does)
  addCard(s9, 0.65, 1.5, 5.7, 5.25);
  s9.addText('Hard Product Guardrails (Strictly Developmental)', {
    x: 0.9,
    y: 1.72,
    w: 5.2,
    h: 0.38,
    fontFace: FONT_HEAD,
    fontSize: 15,
    bold: true,
    color: NAVY,
  });

  const guardrails = [
    ['No Bell-Curve Rankings', 'Never ranks employees into forced distributions or comparative percentiles.'],
    ['No Automated Ratings / Increments', 'Outputs cannot trigger appraisal grades, compensation hikes, or promotion scores.'],
    ['No PIP or Termination Triggers', 'All synthesis & 30-60-90 plans stay strictly behavioral and coaching-oriented.'],
    ['Locked Exports Until Human Approval', 'Print Brief, Export IDP (.md), and Copy Coaching Guide stay disabled in draft mode.'],
    ['Automatic Re-Lock on Edits', 'Any post-approval edit to themes, bias decisions, or IDP immediately re-locks export.'],
  ];

  guardrails.forEach(([gt, gd], idx) => {
    const gy = 2.28 + idx * 0.84;
    s9.addText(`■  ${gt}`, {
      x: 0.9,
      y: gy,
      w: 5.2,
      h: 0.28,
      fontFace: FONT_HEAD,
      fontSize: 12,
      bold: true,
      color: TEAL_DARK,
    });
    s9.addText(gd, {
      x: 1.15,
      y: gy + 0.28,
      w: 4.95,
      h: 0.44,
      fontFace: FONT_BODY,
      fontSize: 11,
      color: SLATE_600,
    });
  });

  // Right: 4-Part HRBP Sign-Off & Audit Ledger
  addCard(s9, 6.65, 1.5, 6.03, 5.25, { fill: WHITE, border: TEAL, borderWidth: 1.1 });
  s9.addText('Mandatory HRBP Approval Checkpoint & Audit Log', {
    x: 6.9,
    y: 1.72,
    w: 5.5,
    h: 0.38,
    fontFace: FONT_HEAD,
    fontSize: 15,
    bold: true,
    color: NAVY,
  });

  const checkpoints = [
    '1. Verify Themes & 30-60-90 Actions: Review verbatim anonymized quote mapping and refine inline.',
    '2. Confirm POSH Quarantine (Conditional): Explicit checkbox attesting separate HR/IC routing & exclusion from coaching plan.',
    '3. Enter Reviewing HRBP Name & Designation: Stamped directly onto the Human-Signed final brief.',
    '4. Sign Mandatory DPDP Attestation: Confirms output is an advisory development plan—not an automated rating or PIP trigger.',
  ];

  s9.addText(
    checkpoints.map((c) => ({ text: c, options: { breakLine: true, paraSpaceAfter: 9 } })),
    {
      x: 6.9,
      y: 2.24,
      w: 5.5,
      h: 2.55,
      fontFace: FONT_BODY,
      fontSize: 11.5,
      color: SLATE_900,
      lineSpacingMultiple: 1.25,
    }
  );

  addCard(s9, 6.9, 4.92, 5.52, 1.56, { fill: CANVAS, border: BORDER });
  s9.addText('4-Tab Governance Audit Ledger', {
    x: 7.1,
    y: 5.06,
    w: 5.1,
    h: 0.28,
    fontFace: FONT_HEAD,
    fontSize: 11.5,
    bold: true,
    color: NAVY,
  });
  s9.addText(
    '• Verbatim Evidence Map (every theme linked to masked quotes)\n• Exact PII Redaction & k-Anonymity Transformation Log\n• Bias Flag Accept / Dismiss Decisions\n• Live Timestamped HRBP Decision Audit Trail',
    {
      x: 7.1,
      y: 5.38,
      w: 5.1,
      h: 0.98,
      fontFace: FONT_BODY,
      fontSize: 10.5,
      color: SLATE_600,
      lineSpacingMultiple: 1.28,
    }
  );
}

// ============================================================================
// SLIDE 10: ARCHITECTURE, TECH STACK & ENTERPRISE IMPACT
// ============================================================================
{
  const s10 = pptx.addSlide();
  addSlideHeader(
    s10,
    'Architecture & Impact',
    'Production Full-Stack Architecture & Measurable HRBP Value',
    10
  );

  // Architecture flow boxes across top
  const archBoxes = [
    ['Executive UI', 'React + TypeScript + Tailwind\n(+ Streamlit app.py option)'],
    ['Privacy Shield', 'Deterministic PII Scrubber\n+ k<3 Anonymity Engine'],
    ['Secure Backend', 'Express /api/analyze\n+ Server-Side Rescrub'],
    ['Gemini AI Engine', '@google/genai SDK\nStructured JSON Output'],
    ['Signed Brief', 'Print-Ready PDF, .md\n& Timestamped Audit Log'],
  ];

  archBoxes.forEach(([label, sub], idx) => {
    const x = 0.65 + idx * 2.46;
    addCard(s10, x, 1.55, 2.22, 1.48, {
      fill: idx === 1 || idx === 3 ? NAVY : WHITE,
      border: idx === 1 || idx === 3 ? NAVY : BORDER,
    });
    const isDark = idx === 1 || idx === 3;
    s10.addText(label, {
      x: x + 0.14,
      y: 1.72,
      w: 1.94,
      h: 0.34,
      fontFace: FONT_HEAD,
      fontSize: 12.5,
      bold: true,
      color: isDark ? '5EEAD4' : NAVY,
      align: 'center',
    });
    s10.addText(sub, {
      x: x + 0.14,
      y: 2.12,
      w: 1.94,
      h: 0.78,
      fontFace: FONT_BODY,
      fontSize: 10.2,
      color: isDark ? 'E2E8F0' : SLATE_600,
      align: 'center',
      lineSpacingMultiple: 1.25,
    });
    if (idx < archBoxes.length - 1) {
      s10.addText('→', {
        x: x + 2.22,
        y: 2.08,
        w: 0.24,
        h: 0.35,
        fontFace: FONT_HEAD,
        fontSize: 16,
        bold: true,
        color: TEAL,
        align: 'center',
      });
    }
  });

  // 3 Impact KPI Cards
  const kpis = [
    ['~75% Faster', 'HRBP Synthesis Turnaround', 'Cuts multi-rater prep from 8–12 hours to under 30 minutes of verified human review.'],
    ['100% Masked', 'Zero Raw PII to Cloud AI', 'Names, emails, phones, medical notes, institutes & CTC are stripped before API calls.'],
    ['Audit-Ready', 'DPDP & POSH Governance', 'Full evidence traceability, POSH quarantine & human-signed attestation on every brief.'],
  ];

  kpis.forEach(([big, title, desc], idx) => {
    const x = 0.65 + idx * 4.1;
    addCard(s10, x, 3.35, 3.84, 2.05);
    s10.addText(big, {
      x: x + 0.24,
      y: 3.55,
      w: 3.36,
      h: 0.5,
      fontFace: FONT_HEAD,
      fontSize: 24,
      bold: true,
      color: TEAL_DARK,
    });
    s10.addText(title, {
      x: x + 0.24,
      y: 4.1,
      w: 3.36,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 13,
      bold: true,
      color: NAVY,
    });
    s10.addText(desc, {
      x: x + 0.24,
      y: 4.46,
      w: 3.36,
      h: 0.78,
      fontFace: FONT_BODY,
      fontSize: 11,
      color: SLATE_600,
      lineSpacingMultiple: 1.25,
    });
  });

  // Closing Thank You Banner
  addCard(s10, 0.65, 5.68, 12.03, 1.15, { fill: NAVY, border: NAVY });
  s10.addText('Thank You  ·  Questions & Live Demo', {
    x: 0.95,
    y: 5.86,
    w: 7.0,
    h: 0.4,
    fontFace: FONT_HEAD,
    fontSize: 18,
    bold: true,
    color: WHITE,
  });
  s10.addText('Performance Feedback Synthesizer  ·  Built by Prapti and Shrusti', {
    x: 0.95,
    y: 6.3,
    w: 7.5,
    h: 0.32,
    fontFace: FONT_BODY,
    fontSize: 12,
    color: '5EEAD4',
  });
  s10.addText('Ready for Live Jury Testing\nSample Case 1 · Sample Case 2 · CSV Upload', {
    x: 8.6,
    y: 5.95,
    w: 3.8,
    h: 0.65,
    fontFace: FONT_MONO,
    fontSize: 10.5,
    color: 'CBD5E1',
    align: 'right',
    lineSpacingMultiple: 1.35,
  });
}

async function main() {
  const outDir = path.resolve(process.cwd(), 'public');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'Performance_Feedback_Synthesizer_Pitch_Deck.pptx');

  const rawBuffer = (await pptx.write({
    outputType: 'nodebuffer',
    compression: true,
  })) as Buffer;

  // Post-process zip to fix pptxgenjs 4.0.1 duplicate cNvPr IDs on slides containing tables
  const zip = await JSZip.loadAsync(rawBuffer);
  const slideFiles = Object.keys(zip.files).filter((f) =>
    /^ppt\/slides\/slide\d+\.xml$/.test(f)
  );

  for (const slideFile of slideFiles) {
    const xml = await zip.files[slideFile].async('string');
    let nextId = 1;
    const fixedXml = xml.replace(/<p:cNvPr id="\d+"/g, () => {
      const tag = `<p:cNvPr id="${nextId}"`;
      nextId += 1;
      return tag;
    });
    zip.file(slideFile, fixedXml);
  }

  const cleanBuffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  fs.writeFileSync(outPath, cleanBuffer);
  const stats = fs.statSync(outPath);
  console.log(`Generated clean PPTX: ${outPath} (${stats.size} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
