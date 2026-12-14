import { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Edit3,
  MessageSquareQuote,
  Scale,
  ShieldAlert,
  X,
} from 'lucide-react';
import type {
  AnalysisResult,
  BiasDecision,
  BiasType,
  BlindSpotTheme,
  PrivacyShieldResult,
  SynthesizedTheme,
} from '../types/feedback.ts';

interface SynthesisBiasStepProps {
  analysis: AnalysisResult;
  privacyResult: PrivacyShieldResult;
  biasDecisions: Record<string, BiasDecision>;
  onDecideBias: (biasId: string, decision: BiasDecision) => void;
  onUpdateStrength: (id: string, patch: Partial<SynthesizedTheme>) => void;
  onUpdateBlindSpot: (id: string, patch: Partial<BlindSpotTheme>) => void;
  onContinueToIdp: () => void;
}

const BIAS_FILTERS: ('All' | BiasType)[] = [
  'All',
  'Hedged Upward Feedback',
  'Trait Label',
  'Recency Bias',
  'Single-Rater Outlier',
  'Gendered/Subjective Framing',
];

export function SynthesisBiasStep({
  analysis,
  privacyResult,
  biasDecisions,
  onDecideBias,
  onUpdateStrength,
  onUpdateBlindSpot,
  onContinueToIdp,
}: SynthesisBiasStepProps) {
  const [selectedBiasFilter, setSelectedBiasFilter] = useState<'All' | BiasType>('All');
  const [editingStrengthId, setEditingStrengthId] = useState<string | null>(null);
  const [editingBlindSpotId, setEditingBlindSpotId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSummary, setDraftSummary] = useState('');
  const [draftGapNote, setDraftGapNote] = useState('');

  const resolvedBiasCount = analysis.biasAudit.filter(
    (b) => biasDecisions[b.id] && biasDecisions[b.id] !== 'pending'
  ).length;

  const filteredBias =
    selectedBiasFilter === 'All'
      ? analysis.biasAudit
      : analysis.biasAudit.filter((item) => item.biasType === selectedBiasFilter);

  const startEditStrength = (item: SynthesizedTheme) => {
    setEditingStrengthId(item.id);
    setDraftTitle(item.theme);
    setDraftSummary(item.summary);
  };

  const saveStrength = (id: string) => {
    onUpdateStrength(id, { theme: draftTitle.trim(), summary: draftSummary.trim() });
    setEditingStrengthId(null);
  };

  const startEditBlindSpot = (item: BlindSpotTheme) => {
    setEditingBlindSpotId(item.id);
    setDraftTitle(item.theme);
    setDraftSummary(item.summary);
    setDraftGapNote(item.selfVsOthersNote);
  };

  const saveBlindSpot = (id: string) => {
    onUpdateBlindSpot(id, {
      theme: draftTitle.trim(),
      summary: draftSummary.trim(),
      selfVsOthersNote: draftGapNote.trim(),
    });
    setEditingBlindSpotId(null);
  };

  return (
    <div className="space-y-8">
      {/* Header & Executive KPI Strip */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-[#0D9488] tracking-wide mb-1.5">
              Step 2 · Explainable Multi-Rater Synthesis &amp; Fairness Audit
            </p>
            <h1 className="text-2xl font-bold text-[#0F2540] tracking-tight">
              Developmental Insights for{' '}
              <span className="font-mono text-[#0F766E]">{privacyResult.employeeToken}</span> —{' '}
              {privacyResult.roleTitle}
            </h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              {analysis.executiveSummary}
            </p>
          </div>
          <div className="text-xs text-slate-500 shrink-0 lg:text-right tabular-nums space-y-1">
            <p className="font-medium text-[#0F2540]">{privacyResult.reviewCycle}</p>
            <p>
              {privacyResult.maskedEntries.length} anonymized raters · {privacyResult.totalRedactions}{' '}
              PII fields masked
            </p>
            {privacyResult.kAnonymityActive && (
              <p className="text-amber-700 font-medium">
                k-Anonymity Active ([COMBINED_COLLEAGUES])
              </p>
            )}
          </div>
        </div>

        {/* 4-column structural KPI grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-[#F8FAFC]">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              Behavior-vs.-Trait Objectivity
            </p>
            <div className="mt-2 flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-bold font-mono text-[#0F2540]">
                {analysis.metrics.objectivityScore}%
              </span>
              <span className="text-xs text-slate-500">
                {analysis.metrics.objectivityScore >= 75
                  ? 'High behavioral specificity'
                  : analysis.metrics.objectivityScore >= 50
                    ? 'Moderate — review flags'
                    : 'Low — high trait/bias density'}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {analysis.metrics.objectivityRationale}
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Rater Alignment Index</p>
            <div className="mt-2 flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-bold font-mono text-[#0F2540]">
                {analysis.metrics.raterAlignmentIndex}%
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {analysis.metrics.alignmentLabel}
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              Bias &amp; Cultural-Hedge Audit
            </p>
            <div className="mt-2 flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-bold font-mono text-[#0F2540]">
                {resolvedBiasCount}/{analysis.biasAudit.length}
              </span>
              <span className="text-xs text-slate-500">flags reviewed</span>
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed tabular-nums">
              Includes {analysis.metrics.hedgedFeedbackCount} hedged upward feedback remark
              {analysis.metrics.hedgedFeedbackCount === 1 ? '' : 's'} decoded.
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">POSH / Misconduct Screen</p>
            <div className="mt-2 flex items-center gap-2 tabular-nums">
              {analysis.poshAlerts.length > 0 ? (
                <>
                  <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
                  <span className="text-xl font-bold font-mono text-red-700">
                    {analysis.poshAlerts.length} Quarantined
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5 text-[#0D9488] shrink-0" />
                  <span className="text-xl font-bold font-mono text-[#0F766E]">Clear</span>
                </>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {analysis.poshAlerts.length > 0
                ? 'Isolated in HR-Only Escalation Card; excluded from employee IDP.'
                : 'No harassment, hostility, or POSH disclosures detected.'}
            </p>
          </div>
        </div>
      </section>

      {/* HR-ONLY CONFIDENTIAL POSH / MISCONDUCT QUARANTINE CARD */}
      {analysis.poshAlerts.length > 0 && (
        <section
          aria-label="HR-Only Confidential POSH Escalation"
          className="bg-red-50/80 border border-red-300 rounded-xl p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-red-200">
            <div className="flex items-center gap-2.5">
              <AlertOctagon className="w-5 h-5 text-red-700 shrink-0" />
              <h2 className="text-base font-bold text-red-900">
                HR-Only Confidential Escalation · POSH / Workplace Misconduct Quarantine
              </h2>
            </div>
            <span className="text-xs font-semibold text-red-800 whitespace-nowrap">
              Excluded from Employee IDP &amp; 1:1 Coaching Brief
            </span>
          </div>

          <div className="divide-y divide-red-200 mt-2">
            {analysis.poshAlerts.map((alert) => (
              <div key={alert.id} className="py-4 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-red-900">
                  <span className="font-semibold">{alert.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{alert.raterToken}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-red-700">Severity: {alert.severity}</span>
                </div>
                <blockquote className="text-sm text-red-950 bg-white/90 border border-red-200 rounded-lg px-4 py-3 leading-relaxed">
                  &ldquo;{alert.redactedExcerpt}&rdquo;
                </blockquote>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-1">
                  <div>
                    <span className="font-semibold text-red-900 block mb-0.5">
                      Why Quarantined
                    </span>
                    <p className="text-red-900/90 leading-relaxed">{alert.rationale}</p>
                  </div>
                  <div>
                    <span className="font-semibold text-red-900 block mb-0.5">
                      Recommended HR / Internal Committee (IC) Action
                    </span>
                    <p className="text-red-900/90 leading-relaxed">{alert.recommendedHrAction}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <p className="text-xs text-red-800 pt-3 border-t border-red-200">
            <strong>Mandatory Sign-Off Gate:</strong> In Step 4, the reviewing HRBP must explicitly
            attest that this disclosure has been routed separately to HR / Internal Committee (IC)
            under the POSH Act (2013) before final coaching export is unlocked.
          </p>
        </section>
      )}

      {/* Consensus Strengths & Key Blind Spots */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Consensus Strengths */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#0F2540]">Consensus Strengths</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Consistent positive behaviors corroborated across raters
              </p>
            </div>
            <span className="text-xs font-mono text-[#0F766E] tabular-nums">
              {analysis.consensusStrengths.length} themes
            </span>
          </div>

          <div className="divide-y divide-slate-200">
            {analysis.consensusStrengths.map((item) => {
              const isEditing = editingStrengthId === item.id;
              return (
                <div key={item.id} className="p-6 space-y-3">
                  {isEditing ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        className="w-full px-3 py-1.5 text-sm font-semibold border border-slate-300 rounded-md focus:outline-none focus:border-[#0D9488]"
                      />
                      <textarea
                        value={draftSummary}
                        onChange={(e) => setDraftSummary(e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0D9488]"
                      />
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingStrengthId(null)}
                          className="px-3 py-1 text-xs text-slate-600 hover:text-slate-900"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveStrength(item.id)}
                          className="px-3 py-1 text-xs font-medium text-white bg-[#0D9488] rounded-md hover:bg-[#0F766E]"
                        >
                          Save Edit
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold text-[#0F2540]">{item.theme}</h3>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {item.raterCount} rater{item.raterCount === 1 ? '' : 's'} ·{' '}
                            {item.raterGroups.join(', ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => startEditStrength(item)}
                          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#0F2540] shrink-0"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">{item.summary}</p>
                    </>
                  )}

                  {/* Traceable Anonymized Evidence */}
                  {item.evidenceQuotes.length > 0 && (
                    <div className="pt-2 space-y-2">
                      <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                        <MessageSquareQuote className="w-3.5 h-3.5 text-[#0D9488]" />
                        <span>Traceable Anonymized Evidence</span>
                      </p>
                      <div className="space-y-1.5">
                        {item.evidenceQuotes.map((ev, i) => (
                          <div
                            key={i}
                            className="text-xs text-slate-600 bg-[#F8FAFC] border border-slate-200/80 rounded-md px-3 py-2 leading-relaxed"
                          >
                            <span className="font-mono text-[#0F766E] font-medium">
                              {ev.raterToken}
                            </span>
                            <span className="text-slate-400 mx-1.5">·</span>
                            <span className="text-slate-500">{ev.raterGroup}:</span>{' '}
                            <span className="text-slate-700">&ldquo;{ev.quote}&rdquo;</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Key Blind Spots */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#0F2540]">
                Key Developmental Blind Spots
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Observable coaching opportunities &amp; self-awareness gaps
              </p>
            </div>
            <span className="text-xs font-mono text-amber-700 tabular-nums">
              {analysis.blindSpots.length} themes
            </span>
          </div>

          <div className="divide-y divide-slate-200">
            {analysis.blindSpots.map((item) => {
              const isEditing = editingBlindSpotId === item.id;
              return (
                <div key={item.id} className="p-6 space-y-3">
                  {isEditing ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        className="w-full px-3 py-1.5 text-sm font-semibold border border-slate-300 rounded-md focus:outline-none focus:border-[#0D9488]"
                      />
                      <textarea
                        value={draftSummary}
                        onChange={(e) => setDraftSummary(e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0D9488]"
                      />
                      <input
                        type="text"
                        value={draftGapNote}
                        onChange={(e) => setDraftGapNote(e.target.value)}
                        placeholder="Self vs. Others note"
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-[#0D9488]"
                      />
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingBlindSpotId(null)}
                          className="px-3 py-1 text-xs text-slate-600 hover:text-slate-900"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveBlindSpot(item.id)}
                          className="px-3 py-1 text-xs font-medium text-white bg-[#0D9488] rounded-md hover:bg-[#0F766E]"
                        >
                          Save Edit
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold text-[#0F2540]">{item.theme}</h3>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {item.raterCount} rater{item.raterCount === 1 ? '' : 's'} ·{' '}
                            {item.raterGroups.join(', ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => startEditBlindSpot(item)}
                          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#0F2540] shrink-0"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">{item.summary}</p>
                      {item.selfVsOthersNote && (
                        <p className="text-xs text-amber-900 bg-amber-50/70 border border-amber-200/80 rounded-md px-3 py-2 leading-relaxed">
                          <strong className="font-semibold">Perception Gap: </strong>
                          {item.selfVsOthersNote}
                        </p>
                      )}
                    </>
                  )}

                  {item.evidenceQuotes.length > 0 && (
                    <div className="pt-1 space-y-1.5">
                      <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                        <MessageSquareQuote className="w-3.5 h-3.5 text-amber-600" />
                        <span>Traceable Anonymized Evidence</span>
                      </p>
                      {item.evidenceQuotes.map((ev, i) => (
                        <div
                          key={i}
                          className="text-xs text-slate-600 bg-[#F8FAFC] border border-slate-200/80 rounded-md px-3 py-2 leading-relaxed"
                        >
                          <span className="font-mono text-[#0F766E] font-medium">
                            {ev.raterToken}
                          </span>
                          <span className="text-slate-400 mx-1.5">·</span>
                          <span className="text-slate-500">{ev.raterGroup}:</span>{' '}
                          <span className="text-slate-700">&ldquo;{ev.quote}&rdquo;</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Cross-Rater Divergence Gaps */}
      {analysis.divergenceGaps.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-[#0F2540]">
              Cross-Rater Divergence Gaps
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Where rater groups experience different sides of the employee’s day-to-day leadership
            </p>
          </div>

          <div className="divide-y divide-slate-200">
            {analysis.divergenceGaps.map((gap) => (
              <div key={gap.id} className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#0F2540]">{gap.dimension}</h3>
                  <span className="text-xs font-medium text-[#0F766E]">{gap.comparisonLabel}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200">
                    <p className="text-xs font-semibold text-slate-500 mb-1">Perspective A</p>
                    <p className="text-sm text-slate-700 leading-relaxed">{gap.groupAPerspective}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200">
                    <p className="text-xs font-semibold text-slate-500 mb-1">Perspective B</p>
                    <p className="text-sm text-slate-700 leading-relaxed">{gap.groupBPerspective}</p>
                  </div>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">
                  <strong className="font-semibold text-[#0F2540]">Coaching Implication: </strong>
                  {gap.coachingImplication}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Built-In Bias, Cultural-Hedge & Fairness Audit */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-[#0D9488]" />
              <h2 className="text-base font-semibold text-[#0F2540]">
                Bias, Cultural-Hedge &amp; Fairness Audit
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Review flagged subjectivity, recency bias, single-rater outliers, and polite Indian-English hedged criticism. Accept behavior-based rewrites or dismiss flags to log your HRBP judgment.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto">
            {BIAS_FILTERS.map((type) => {
              const count =
                type === 'All'
                  ? analysis.biasAudit.length
                  : analysis.biasAudit.filter((b) => b.biasType === type).length;
              if (type !== 'All' && count === 0) return null;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedBiasFilter(type)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
                    selectedBiasFilter === type
                      ? 'bg-white text-[#0F2540] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F2540]'
                  }`}
                >
                  {type} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {filteredBias.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No bias flags in this category.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredBias.map((flag) => {
              const decision = biasDecisions[flag.id] ?? 'pending';
              return (
                <div key={flag.id} className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <AlertTriangle
                        className={`w-4 h-4 shrink-0 ${
                          flag.severity === 'High'
                            ? 'text-red-600'
                            : flag.severity === 'Medium'
                              ? 'text-amber-600'
                              : 'text-slate-500'
                        }`}
                      />
                      <span className="font-semibold text-[#0F2540]">{flag.biasType}</span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-[#0F766E]">{flag.raterToken}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-600">{flag.raterGroup}</span>
                      <span className="text-slate-300">·</span>
                      <span
                        className={`font-medium ${
                          flag.severity === 'High'
                            ? 'text-red-700'
                            : flag.severity === 'Medium'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                        }`}
                      >
                        {flag.severity} Severity
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onDecideBias(flag.id, 'accepted')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                          decision === 'accepted'
                            ? 'bg-[#0D9488] text-white border-[#0D9488]'
                            : 'bg-white text-[#0F2540] border-slate-300 hover:border-[#0D9488] hover:text-[#0F766E]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{decision === 'accepted' ? 'Rewrite Accepted' : 'Accept Rewrite'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDecideBias(flag.id, 'dismissed')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                          decision === 'dismissed'
                            ? 'bg-slate-700 text-white border-slate-700'
                            : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{decision === 'dismissed' ? 'Dismissed' : 'Dismiss Flag'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-2">
                      <p className="text-[11px] font-semibold text-slate-500">
                        Flagged Anonymized Excerpt
                      </p>
                      <p className="text-sm text-slate-800 leading-relaxed">
                        &ldquo;{flag.originalExcerpt}&rdquo;
                      </p>
                      <p className="text-xs text-slate-600 pt-1 border-t border-slate-200/80 leading-relaxed">
                        <strong className="font-semibold text-[#0F2540]">Why Flagged: </strong>
                        {flag.explanation}
                      </p>
                    </div>

                    <div
                      className={`p-4 rounded-lg border space-y-2 ${
                        decision === 'accepted'
                          ? 'bg-[#0D9488]/[0.06] border-[#0D9488]/40'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <p className="text-[11px] font-semibold text-[#0F766E]">
                        Neutral Behavior-Based Rewrite
                        {decision === 'accepted' ? ' (Adopted by HRBP)' : ''}
                      </p>
                      <p className="text-sm text-[#0F2540] leading-relaxed">
                        &ldquo;{flag.neutralRewrite}&rdquo;
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="p-5 bg-[#F8FAFC] border-t border-slate-200 flex items-center justify-between gap-4">
          <span className="text-xs text-slate-600 tabular-nums">
            {resolvedBiasCount} of {analysis.biasAudit.length} bias flags reviewed · Next: customize
            the 30-60-90 Day Development Plan &amp; 1:1 Coaching Guide
          </span>
          <button
            type="button"
            onClick={onContinueToIdp}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F2540] rounded-lg hover:bg-[#173558] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Continue to 30-60-90 Day IDP</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
