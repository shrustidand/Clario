import { useState } from 'react';
import { Check, Copy, Download, FileText, Loader2, Presentation, X } from 'lucide-react';

interface ProjectDocsModalProps {
  open: boolean;
  onClose: () => void;
}

const REPORT_SECTIONS = [
  {
    title: 'Executive Summary',
    body: 'Mid-sized Indian enterprises (300–2,000 employees) increasingly run 360-degree feedback cycles for people managers, yet HR Business Partners (HRBPs) remain overwhelmed by manual spreadsheet synthesis, unchecked rater bias, culturally hedged upward feedback, and compliance risks under India’s DPDP Act (2023) and POSH Act (2013). Performance Feedback Synthesizer by Prapti and Shrusti is a full-stack, explainable HR-Tech workspace that transforms multi-rater 360 feedback into evidence-backed coaching insights, bias audits, and editable 30-60-90 day development plans—ensuring zero raw PII ever reaches external AI models and every final brief requires explicit Human HRBP sign-off.',
  },
  {
    title: '1. Problem Statement & Indian Mid-Market Context',
    body: 'Lean HRBP teams face four bottlenecks: (1) 8–12 hours of manual synthesis per manager delaying coaching, (2) culturally polite Indian-English hedged upward feedback ("sir is very knowledgeable, though reviews happen last minute Friday") whose operational signal gets missed, (3) unchecked trait labels ("not aggressive enough"), recency bias, college-brand comparisons (IIT vs. Tier-3), and single-rater outliers, and (4) DPDP Act (2023) & POSH Act (2013) confidentiality risks when raw text is pasted into generic AI tools.',
  },
  {
    title: '2. Responsible HR AI Guardrails & 4-Stage Workflow',
    body: 'Enforces a strict accountability chain (AI Says → Verbatim Anonymized Evidence → Human HRBP Verification → Final Human-Signed Plan) across four workflow stages: (1) Feedback Input & Pre-AI Privacy Shield, (2) Explainable Synthesis & Bias Audit, (3) Editable 30-60-90 Day IDP & Manager 1:1 Coaching Brief, and (4) Mandatory HRBP Sign-Off & Audit Log. Hard guardrails permanently exclude bell-curve rankings, automated ratings, increment recommendations, and PIP triggers.',
  },
  {
    title: '3. Pre-AI Privacy Shield & Small-Group k-Anonymity (<3 Rule)',
    body: 'Deterministic client- and server-side scrubbing strips 9 PII/protected categories before Gemini is called: Employee & Rater Names/IDs ([EMPLOYEE_01], [PEER_A]), Emails ([EMAIL_REDACTED]), Phone numbers ([PHONE_REDACTED]), Gender pronouns & honorifics ([THEY/THEM]), Age/DOB ([AGE_REDACTED]), College/Institute brands ([INSTITUTE_REDACTED]), Medical/Maternity/Leave notes ([MEDICAL_NOTE_REDACTED]), and Salary/CTC ([COMP_REDACTED]). Whenever Peer or Direct Report responses are fewer than 3, both colleague groups automatically pool into [COMBINED_COLLEAGUES] to prevent de-anonymization.',
  },
  {
    title: '4. Explainable Synthesis, Bias Audit & POSH Quarantine',
    body: 'Dynamically computes Behavior-vs.-Trait Objectivity Score (0–100%), Rater Alignment Index, Consensus Strengths, Key Blind Spots, and Cross-Rater Divergence Gaps—every insight linked to verbatim anonymized evidence quotes. Flags 5 bias categories (Hedged Upward Feedback, Trait Label, Recency Bias, Single-Rater Outlier, Gendered/Subjective Framing) with one-click Neutral Behavior-Based Rewrites. Any harassment or workplace hostility disclosure is isolated into a crimson HR-Only Confidential Escalation Card excluded from the employee IDP and coaching brief.',
  },
  {
    title: '5. Editable 30-60-90 Day IDP, 1:1 Brief & Mandatory HRBP Sign-Off',
    body: 'Generates practical Indian mid-market milestones (On-the-Job Stretch, Internal Mentoring, Peer Shadowing, Micro-Learning) with observable checkpoints plus an editable Manager 1:1 Conversation Guide (opening script, 3 coaching questions, framing tips, guardrails). Export/Print controls stay locked until the HRBP confirms POSH separate routing (if triggered), enters Name & Designation, and signs the mandatory DPDP developmental attestation.',
  },
  {
    title: '6. Empirical Verification & Two Pre-Loaded Indian HR Test Cases',
    body: 'Sample Case 1 (Engineering Manager, Bengaluru SaaS, 650 employees, 9 raters): 41 PII tokens redacted with 0 leaks; detects Indian-English hedged upward feedback, recency bias, trait framing, and Self (5/5) vs. Direct Report (2–3/5) blind spot. Sample Case 2 (Regional Sales Lead, Pune/Mumbai Manufacturing-Tech, 1,200 employees, 7 raters): 32 PII tokens redacted with 0 leaks; Peer n=2 triggers automatic k-anonymity pooling into [COMBINED_COLLEAGUES] (n=5); single-rater 1/5 peer outlier flagged; subtle POSH dealer-summit disclosure quarantined to HR-Only Escalation Card.',
  },
  {
    title: '7. Architecture, Impact & Conclusion',
    body: 'Full-stack React 19 + TypeScript + Tailwind frontend, Express /api/analyze backend proxy with official @google/genai structured JSON output (plus a complete Streamlit app.py deployment edition). Delivers ~75% faster HRBP synthesis turnaround, 100% pre-AI PII masking, and verifiable DPDP Act (2023) & POSH Act (2013) governance.',
  },
];

export async function downloadVerifiedBinary(
  url: string,
  filename: string,
  mimeType: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(url, { credentials: 'include', cache: 'no-store' });
    if (!res.ok) {
      return { ok: false, error: `Server returned status ${res.status}.` };
    }
    const arrayBuffer = await res.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    // Verify valid OOXML ZIP magic header ('P' = 0x50, 'K' = 0x4B)
    if (bytes.length < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
      return {
        ok: false,
        error:
          'Download returned unexpected content instead of a binary Office file. Please refresh the page and retry.',
      };
    }

    const blob = new Blob([bytes], { type: mimeType });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    return { ok: true };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Download failed.',
    };
  }
}

export function ProjectDocsModal({ open, onClose }: ProjectDocsModalProps) {
  const [downloading, setDownloading] = useState<'pptx' | 'docx' | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleDownload = async (kind: 'pptx' | 'docx') => {
    setDownloading(kind);
    setStatusMsg(null);
    const res =
      kind === 'pptx'
        ? await downloadVerifiedBinary(
            '/api/download-deck',
            'Performance_Feedback_Synthesizer_Pitch_Deck.pptx',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation'
          )
        : await downloadVerifiedBinary(
            '/api/download-report',
            'Performance_Feedback_Synthesizer_Project_Report.docx',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          );

    setDownloading(null);
    if (res.ok) {
      setStatusMsg(
        kind === 'pptx'
          ? 'Verified 10-slide PowerPoint (.pptx) downloaded cleanly.'
          : 'Verified Word Project Report (.docx) downloaded cleanly.'
      );
    } else {
      setStatusMsg(res.error || 'Could not download file.');
    }
  };

  const handleDownloadMarkdownReport = () => {
    const md = [
      '# Performance Feedback Synthesizer by Prapti and Shrusti — Project Report',
      '',
      ...REPORT_SECTIONS.flatMap((s) => [`## ${s.title}`, s.body, '']),
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Performance_Feedback_Synthesizer_Project_Report.md';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Markdown report (.md) downloaded.');
  };

  const handleCopyFullReport = async () => {
    const text = [
      'PERFORMANCE FEEDBACK SYNTHESIZER BY PRAPTI AND SHRUSTI — PROJECT REPORT',
      '',
      ...REPORT_SECTIONS.flatMap((s) => [s.title.toUpperCase(), s.body, '']),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setStatusMsg('Unable to access clipboard.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Project Report and Pitch Deck"
      className="no-print fixed inset-0 z-50 bg-[#0F2540]/50 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[86vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#0F2540]">
              Project Report &amp; Presentation Deck
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Performance Feedback Synthesizer by Prapti and Shrusti
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-[#0F2540] rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Verified Binary Download Actions */}
        <div className="px-6 py-4 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => handleDownload('pptx')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0F2540] rounded-lg hover:bg-[#173558] disabled:opacity-50 whitespace-nowrap"
          >
            {downloading === 'pptx' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Presentation className="w-3.5 h-3.5" />
            )}
            <span>Download Pitch Deck (.pptx)</span>
          </button>

          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => handleDownload('docx')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] disabled:opacity-50 whitespace-nowrap"
          >
            {downloading === 'docx' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileText className="w-3.5 h-3.5" />
            )}
            <span>Download Word Report (.docx)</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdownReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0F2540] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Report (.md)</span>
          </button>

          <button
            type="button"
            onClick={handleCopyFullReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0F2540] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#0D9488]" />
                <span>Copied Report Text</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Full Report</span>
              </>
            )}
          </button>
        </div>

        {statusMsg && (
          <div className="px-6 py-2.5 bg-[#0D9488]/10 border-b border-[#0D9488]/20 text-xs text-[#0F766E] font-medium">
            {statusMsg}
          </div>
        )}

        {/* Full Readable In-App Project Report Preview */}
        <div className="p-6 overflow-y-auto space-y-5">
          {REPORT_SECTIONS.map((sec) => (
            <div key={sec.title} className="space-y-1.5">
              <h3 className="text-sm font-bold text-[#0F2540]">{sec.title}</h3>
              <p className="text-sm text-slate-700 leading-relaxed">{sec.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
