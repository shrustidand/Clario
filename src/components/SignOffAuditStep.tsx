import { useState } from 'react';
import {
  AlertOctagon,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  FileCheck2,
  Lock,
  Printer,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import type {
  AnalysisResult,
  AuditLogEntry,
  BiasDecision,
  HrbpSignOff,
  PrivacyShieldResult,
} from '../types/feedback.ts';

interface SignOffAuditStepProps {
  analysis: AnalysisResult;
  privacyResult: PrivacyShieldResult;
  biasDecisions: Record<string, BiasDecision>;
  auditLog: AuditLogEntry[];
  signOff: HrbpSignOff;
  onUpdateSignOffDraft: (patch: Partial<HrbpSignOff>) => void;
  onApproveSignOff: () => void;
  onRevokeSignOff: () => void;
  onPrintFinal: () => void;
  onExportMarkdown: () => void;
  onCopyCoachingGuide: () => Promise<boolean>;
}

type AuditTab = 'evidence' | 'privacy' | 'bias' | 'trail';

function formatTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  } catch {
    return iso;
  }
}

export function SignOffAuditStep({
  analysis,
  privacyResult,
  biasDecisions,
  auditLog,
  signOff,
  onUpdateSignOffDraft,
  onApproveSignOff,
  onRevokeSignOff,
  onPrintFinal,
  onExportMarkdown,
  onCopyCoachingGuide,
}: SignOffAuditStepProps) {
  const [activeTab, setActiveTab] = useState<AuditTab>('evidence');
  const [copiedNotice, setCopiedNotice] = useState(false);

  const hasPoshAlert = analysis.poshAlerts.length > 0;
  const resolvedBiasCount = analysis.biasAudit.filter(
    (b) => biasDecisions[b.id] && biasDecisions[b.id] !== 'pending'
  ).length;

  const canApprove =
    signOff.reviewerName.trim().length >= 2 &&
    signOff.reviewerDesignation.trim().length >= 2 &&
    signOff.advisoryAttestationConfirmed &&
    (!hasPoshAlert || signOff.poshRoutedConfirmed);

  const handleCopyClick = async () => {
    const ok = await onCopyCoachingGuide();
    if (ok) {
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2500);
    }
  };

  return (
    <div className="space-y-8">
      {/* Mandatory Human HRBP Approval Checkpoint */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-[#0D9488] tracking-wide mb-1.5">
              Step 4 · Mandatory Human HRBP Approval Checkpoint &amp; Verbatim Audit Ledger
            </p>
            <h1 className="text-2xl font-bold text-[#0F2540] tracking-tight">
              Verify Evidence &amp; Sign Off Developmental Brief
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Enforcing the 4-stage Responsible HR AI workflow (AI Says → Verbatim Evidence →
              Human Verification → Final Human-Signed Conclusion). Final export, print, and copy
              controls remain locked until HRBP attestation is recorded.
            </p>
          </div>

          <div className="text-xs shrink-0 lg:text-right">
            {signOff.approved && signOff.signedAt ? (
              <div className="space-y-1 text-[#0F766E]">
                <p className="font-semibold inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Human-Signed Final Document</span>
                </p>
                <p className="text-slate-600">
                  {signOff.reviewerName} · {signOff.reviewerDesignation}
                </p>
                <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {formatTimestamp(signOff.signedAt)}
                </p>
              </div>
            ) : (
              <div className="space-y-1 text-amber-800">
                <p className="font-semibold inline-flex items-center gap-1.5">
                  <Lock className="w-4 h-4" />
                  <span>AI Advisory Draft — Pending HRBP Review</span>
                </p>
                <p className="text-slate-500 tabular-nums">
                  {resolvedBiasCount}/{analysis.biasAudit.length} bias flags reviewed ·{' '}
                  {privacyResult.totalRedactions} PII items masked
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Approval Form or Signed-Off Banner */}
        <div className="p-6 space-y-5">
          {!signOff.approved ? (
            <>
              {/* POSH Mandatory Escalation Checkbox if triggered */}
              {hasPoshAlert && (
                <div className="p-4 rounded-lg bg-red-50/80 border border-red-300 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-red-900">
                    <AlertOctagon className="w-4 h-4 text-red-700 shrink-0" />
                    <span>
                      Mandatory POSH / Misconduct Quarantine Confirmation ({analysis.poshAlerts.length}{' '}
                      flagged item{analysis.poshAlerts.length === 1 ? '' : 's'})
                    </span>
                  </div>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={signOff.poshRoutedConfirmed}
                      onChange={(e) =>
                        onUpdateSignOffDraft({ poshRoutedConfirmed: e.target.checked })
                      }
                      className="mt-0.5 h-4 w-4 rounded border-red-400 text-red-700 focus:ring-red-600"
                    />
                    <span className="text-sm text-red-950 font-medium leading-snug">
                      I confirm this flagged item has been routed separately to HR / Internal
                      Committee (IC) and excluded from the coaching plan.
                    </span>
                  </label>
                </div>
              )}

              {/* Reviewer Identity */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    Reviewing HRBP Full Name *
                  </span>
                  <input
                    type="text"
                    value={signOff.reviewerName}
                    onChange={(e) => onUpdateSignOffDraft({ reviewerName: e.target.value })}
                    placeholder="e.g. Kavita Nair"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-[#0F2540] focus:outline-none focus:border-[#0D9488]"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    Designation / Function *
                  </span>
                  <input
                    type="text"
                    value={signOff.reviewerDesignation}
                    onChange={(e) => onUpdateSignOffDraft({ reviewerDesignation: e.target.value })}
                    placeholder="e.g. Senior HR Business Partner — Engineering"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-[#0F2540] focus:outline-none focus:border-[#0D9488]"
                  />
                </label>
              </div>

              {/* Mandatory Advisory Attestation */}
              <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={signOff.advisoryAttestationConfirmed}
                    onChange={(e) =>
                      onUpdateSignOffDraft({ advisoryAttestationConfirmed: e.target.checked })
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-400 text-[#0D9488] focus:ring-[#0D9488]"
                  />
                  <span className="text-sm text-[#0F2540] leading-snug">
                    I have verified the anonymized evidence and confirm this output is an advisory
                    development plan—not an automated rating, increment decision, or PIP trigger.
                  </span>
                </label>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
                <p className="text-xs text-slate-500">
                  Signing off timestamps this document with your HRBP identity and unlocks final
                  export options below.
                </p>
                <button
                  type="button"
                  onClick={onApproveSignOff}
                  disabled={!canApprove}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                >
                  <FileCheck2 className="w-4 h-4" />
                  <span>Approve &amp; Sign Off</span>
                </button>
              </div>
            </>
          ) : (
            <div className="p-5 rounded-lg bg-[#0D9488]/[0.06] border border-[#0D9488]/30 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#0F2540]">
                  <ShieldCheck className="w-5 h-5 text-[#0D9488] shrink-0" />
                  <span>
                    Signed off by {signOff.reviewerName} ({signOff.reviewerDesignation})
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  DPDP developmental attestation recorded
                  {hasPoshAlert ? ' · Quarantined POSH alert confirmed routed separately to HR/IC' : ''}.
                  Export and print tools are now unlocked.
                </p>
              </div>
              <button
                type="button"
                onClick={onRevokeSignOff}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Re-open Draft for Edits</span>
              </button>
            </div>
          )}

          {/* Export Controls (Explicitly Locked Until Human Sign-Off) */}
          <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="text-xs text-slate-600">
              {signOff.approved ? (
                <span className="text-[#0F766E] font-medium">
                  Final Human-Signed Exports Unlocked (POSH items automatically excluded)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Complete HRBP Sign-Off above to unlock Export, Print &amp; Copy controls</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!signOff.approved}
                onClick={onPrintFinal}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0F2540] rounded-lg hover:bg-[#173558] disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF Brief</span>
              </button>

              <button
                type="button"
                disabled={!signOff.approved}
                onClick={onExportMarkdown}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#0F2540] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Final IDP (.md)</span>
              </button>

              <button
                type="button"
                disabled={!signOff.approved}
                onClick={handleCopyClick}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#0F2540] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                {copiedNotice ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#0D9488]" />
                    <span>Coaching Guide Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy 1:1 Coaching Guide</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Verbatim Evidence & Audit Log Panel */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-[#0D9488]" />
            <div>
              <h2 className="text-base font-semibold text-[#0F2540]">
                Verbatim Evidence &amp; Governance Audit Ledger
              </h2>
              <p className="text-xs text-slate-500">
                Complete traceability from anonymized source quotes to HRBP decisions
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('evidence')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'evidence'
                  ? 'bg-white text-[#0F2540] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2540]'
              }`}
            >
              Verbatim Evidence
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('privacy')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
                activeTab === 'privacy'
                  ? 'bg-white text-[#0F2540] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2540]'
              }`}
            >
              PII Redactions ({privacyResult.totalRedactions})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bias')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
                activeTab === 'bias'
                  ? 'bg-white text-[#0F2540] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2540]'
              }`}
            >
              Bias Decisions ({analysis.biasAudit.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('trail')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
                activeTab === 'trail'
                  ? 'bg-white text-[#0F2540] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2540]'
              }`}
            >
              HRBP Audit Trail ({auditLog.length})
            </button>
          </div>
        </div>

        {/* Tab A: Verbatim Evidence Mapping */}
        {activeTab === 'evidence' && (
          <div className="divide-y divide-slate-200">
            {[
              ...analysis.consensusStrengths.map((s) => ({
                kind: 'Consensus Strength',
                theme: s.theme,
                quotes: s.evidenceQuotes,
              })),
              ...analysis.blindSpots.map((b) => ({
                kind: 'Developmental Blind Spot',
                theme: b.theme,
                quotes: b.evidenceQuotes,
              })),
            ].map((row, idx) => (
              <div key={idx} className="p-6 space-y-2.5">
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      row.kind === 'Consensus Strength' ? 'text-[#0F766E]' : 'text-amber-800'
                    }`}
                  >
                    {row.kind}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="font-semibold text-[#0F2540] text-sm">{row.theme}</span>
                </div>
                <div className="space-y-1.5">
                  {row.quotes.map((q, qi) => (
                    <div
                      key={qi}
                      className="text-xs text-slate-700 bg-[#F8FAFC] border border-slate-200/80 rounded-md px-3.5 py-2 leading-relaxed"
                    >
                      <span className="font-mono text-[#0F766E] font-medium">{q.raterToken}</span>
                      <span className="text-slate-400 mx-1.5">·</span>
                      <span className="text-slate-500">{q.raterGroup}:</span> &ldquo;{q.quote}&rdquo;
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab B: PII Redactions & k-Anonymity Ledger */}
        {activeTab === 'privacy' && (
          <div>
            {privacyResult.kAnonymitySummary && (
              <div className="px-6 py-3.5 bg-amber-50/70 border-b border-amber-200 text-xs text-amber-950">
                <strong className="font-semibold">k-Anonymity Transformation: </strong>
                {privacyResult.kAnonymitySummary}
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500 font-medium">
                    <th className="py-3 px-6">Source Token</th>
                    <th className="py-3 px-4">PII Category</th>
                    <th className="py-3 px-4">Redacted Value (Local Only)</th>
                    <th className="py-3 px-6">Transmitted Token</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {privacyResult.redactions.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-6 font-mono text-slate-700">{rec.raterToken}</td>
                      <td className="py-2.5 px-4 text-slate-700">{rec.category}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-500">
                        {rec.originalSnippet}
                      </td>
                      <td className="py-2.5 px-6 font-mono font-medium text-[#0F766E]">
                        {rec.replacementToken}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab C: Bias Flag Decisions */}
        {activeTab === 'bias' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500 font-medium">
                  <th className="py-3 px-6">Rater</th>
                  <th className="py-3 px-4">Bias Type</th>
                  <th className="py-3 px-4">HRBP Decision</th>
                  <th className="py-3 px-6">Adopted Framing / Excerpt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {analysis.biasAudit.map((flag) => {
                  const decision = biasDecisions[flag.id] ?? 'pending';
                  return (
                    <tr key={flag.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-6 font-mono text-slate-700 whitespace-nowrap">
                        {flag.raterToken}
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {flag.biasType}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-medium">
                        {decision === 'accepted' ? (
                          <span className="text-[#0F766E]">Rewrite Accepted</span>
                        ) : decision === 'dismissed' ? (
                          <span className="text-slate-600">Flag Dismissed</span>
                        ) : (
                          <span className="text-amber-700">Pending Review</span>
                        )}
                      </td>
                      <td className="py-3 px-6 text-slate-700 leading-relaxed max-w-xl">
                        {decision === 'accepted' ? flag.neutralRewrite : flag.originalExcerpt}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab D: Live Timestamped HRBP Decision Audit Trail */}
        {activeTab === 'trail' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500 font-medium">
                  <th className="py-3 px-6">Timestamp</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-6">Action &amp; Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {auditLog.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-6 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                      {formatTimestamp(entry.timestamp)}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#0F2540] whitespace-nowrap">
                      {entry.category}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">{entry.actor}</td>
                    <td className="py-2.5 px-6 text-slate-700">
                      <strong className="font-medium text-[#0F2540]">{entry.action}:</strong>{' '}
                      {entry.detail}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
