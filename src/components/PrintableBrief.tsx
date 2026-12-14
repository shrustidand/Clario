import type {
  AnalysisResult,
  HrbpSignOff,
  PrivacyShieldResult,
} from '../types/feedback.ts';

interface PrintableBriefProps {
  analysis: AnalysisResult;
  privacyResult: PrivacyShieldResult;
  signOff: HrbpSignOff;
}

export function PrintableBrief({ analysis, privacyResult, signOff }: PrintableBriefProps) {
  const signedDate = signOff.signedAt
    ? new Date(signOff.signedAt).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    : 'Pending';

  return (
    <div className="print-only text-[#0F2540] space-y-6">
      {/* Executive Document Header */}
      <div className="border-b-2 border-[#0F2540] pb-4 flex items-start justify-between gap-6">
        <div>
          <p className="text-xs font-semibold text-[#0D9488]">
            Performance Feedback Synthesizer by Prapti and Shrusti · Human-Signed Developmental Brief
          </p>
          <h1 className="text-2xl font-bold mt-1">
            30-60-90 Day Development Plan &amp; 1:1 Coaching Guide
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Subject Token: {privacyResult.employeeToken} · {privacyResult.roleTitle} ·{' '}
            {privacyResult.department} · {privacyResult.reviewCycle}
          </p>
        </div>
        <div className="text-right text-xs text-slate-700 shrink-0">
          <p className="font-semibold text-[#0F766E]">HRBP Approved &amp; Signed Off</p>
          <p>{signOff.reviewerName}</p>
          <p className="text-slate-500">{signOff.reviewerDesignation}</p>
          <p className="font-mono text-[11px] text-slate-500 mt-0.5">{signedDate}</p>
        </div>
      </div>

      {/* DPDP Notice */}
      <div className="p-3 border border-slate-300 rounded text-xs text-slate-700">
        <strong>DPDP Act (2023) &amp; Responsible HR Attestation:</strong> This document is strictly
        an advisory developmental coaching brief and 30-60-90 day growth plan. It is not an automated
        performance rating, increment decision, bell-curve ranking, or PIP trigger.{' '}
        {privacyResult.totalRedactions} PII items were masked prior to synthesis.
        {analysis.poshAlerts.length > 0 &&
          ' Any confidential HR/POSH disclosures were quarantined separately and excluded from this brief.'}
      </div>

      {/* Executive Summary */}
      <div className="print-break-inside-avoid">
        <h2 className="text-sm font-bold border-b border-slate-200 pb-1 mb-2">
          1. Developmental Summary
        </h2>
        <p className="text-xs leading-relaxed text-slate-800">{analysis.executiveSummary}</p>
      </div>

      {/* Strengths & Blind Spots */}
      <div className="grid grid-cols-2 gap-6 print-break-inside-avoid">
        <div>
          <h2 className="text-sm font-bold border-b border-slate-200 pb-1 mb-2">
            2. Consensus Strengths
          </h2>
          <div className="space-y-2.5">
            {analysis.consensusStrengths.map((s) => (
              <div key={s.id} className="text-xs">
                <p className="font-semibold text-[#0F2540]">
                  {s.theme} ({s.raterCount} raters)
                </p>
                <p className="text-slate-700 mt-0.5 leading-relaxed">{s.summary}</p>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-sm font-bold border-b border-slate-200 pb-1 mb-2">
            3. Key Blind Spots
          </h2>
          <div className="space-y-2.5">
            {analysis.blindSpots.map((b) => (
              <div key={b.id} className="text-xs">
                <p className="font-semibold text-[#0F2540]">
                  {b.theme} ({b.raterCount} raters)
                </p>
                <p className="text-slate-700 mt-0.5 leading-relaxed">{b.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 30-60-90 Day Plan */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold border-b border-slate-200 pb-1">
          4. 30-60-90 Day Individual Development Plan (IDP)
        </h2>
        <p className="text-xs text-slate-800">
          <strong>Focus Goal:</strong> {analysis.idpPlan.focusGoal}
        </p>

        {(
          [
            ['Days 1–30', analysis.idpPlan.days30],
            ['Days 31–60', analysis.idpPlan.days60],
            ['Days 61–90', analysis.idpPlan.days90],
          ] as const
        ).map(([title, items]) => (
          <div key={title} className="print-break-inside-avoid space-y-2">
            <h3 className="text-xs font-bold text-[#0F766E]">{title}</h3>
            {items.map((item) => (
              <div key={item.id} className="border border-slate-200 rounded p-2.5 text-xs">
                <p className="font-semibold text-[#0F2540]">
                  {item.actionTitle} · <span className="font-normal text-slate-600">{item.modality}</span> ·{' '}
                  <span className="font-normal text-slate-600">Owner: {item.owner}</span>
                </p>
                <p className="text-slate-700 mt-1">{item.description}</p>
                <p className="text-slate-700 mt-1">
                  <strong>Success Checkpoint:</strong> {item.successCheckpoint}
                </p>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Manager 1:1 Coaching Brief */}
      <div className="print-break-inside-avoid space-y-2.5">
        <h2 className="text-sm font-bold border-b border-slate-200 pb-1">
          5. Manager 1:1 Coaching Conversation Guide
        </h2>
        <p className="text-xs text-slate-800 leading-relaxed">
          <strong>Opening Script:</strong> &ldquo;{analysis.coachingBrief.openingScript}&rdquo;
        </p>
        <div className="text-xs space-y-1">
          <p className="font-semibold">Coaching Questions:</p>
          <ol className="list-decimal pl-5 space-y-1 text-slate-700">
            {analysis.coachingBrief.coachingQuestions.map((q) => (
              <li key={q.id}>
                <strong>{q.question}</strong> — {q.intent}
              </li>
            ))}
          </ol>
        </div>
        <div className="text-xs space-y-1">
          <p className="font-semibold">Constructive Framing Tips:</p>
          <ul className="list-disc pl-5 space-y-0.5 text-slate-700">
            {analysis.coachingBrief.constructiveFramingTips.map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
