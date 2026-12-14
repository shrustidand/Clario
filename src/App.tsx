import { useMemo, useState } from 'react';
import { IdpCoachingStep } from './components/IdpCoachingStep.tsx';
import { InputPrivacyStep } from './components/InputPrivacyStep.tsx';
import { PrintableBrief } from './components/PrintableBrief.tsx';
import { downloadVerifiedBinary, ProjectDocsModal } from './components/ProjectDocsModal.tsx';
import { SignOffAuditStep } from './components/SignOffAuditStep.tsx';
import { SynthesisBiasStep } from './components/SynthesisBiasStep.tsx';
import { TopBar } from './components/TopBar.tsx';
import { SAMPLE_CASES } from './data/sampleCases.ts';
import { runPrivacyShield } from './lib/privacyShield.ts';
import type {
  AnalysisResult,
  AuditLogEntry,
  BiasDecision,
  BlindSpotTheme,
  CoachingBrief,
  EmployeeContext,
  FeedbackEntry,
  HrbpSignOff,
  IdpPlan,
  SynthesizedTheme,
  WorkflowStep,
} from './types/feedback.ts';

const INITIAL_CASE = SAMPLE_CASES[0];

const EMPTY_SIGN_OFF: HrbpSignOff = {
  approved: false,
  reviewerName: '',
  reviewerDesignation: '',
  poshRoutedConfirmed: false,
  advisoryAttestationConfirmed: false,
  signedAt: null,
};

function makeAuditEntry(
  category: AuditLogEntry['category'],
  actor: string,
  action: string,
  detail: string
): AuditLogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    actor,
    category,
    action,
    detail,
  };
}

export default function App() {
  const [activeStep, setActiveStep] = useState<WorkflowStep>('input');
  const [activeSampleId, setActiveSampleId] = useState<string | null>(INITIAL_CASE.id);
  const [context, setContext] = useState<EmployeeContext>(INITIAL_CASE.context);
  const [entries, setEntries] = useState<FeedbackEntry[]>(INITIAL_CASE.entries);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [biasDecisions, setBiasDecisions] = useState<Record<string, BiasDecision>>({});
  const [signOff, setSignOff] = useState<HrbpSignOff>(EMPTY_SIGN_OFF);
  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);

  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(() => [
    makeAuditEntry(
      'Input',
      'HRBP Session',
      'Loaded Sample Case',
      `${INITIAL_CASE.label} (${INITIAL_CASE.entries.length} rater responses) loaded for pre-AI privacy screening.`
    ),
  ]);

  const privacyResult = useMemo(
    () => runPrivacyShield(context, entries),
    [context, entries]
  );

  const appendLog = (
    category: AuditLogEntry['category'],
    actor: string,
    action: string,
    detail: string
  ) => {
    setAuditLog((prev) => [makeAuditEntry(category, actor, action, detail), ...prev]);
  };

  const resetSignOffIfApproved = (reason: string) => {
    setSignOff((prev) => {
      if (!prev.approved) return prev;
      appendLog(
        'Sign-Off',
        'Governance Guard',
        'Draft Re-Locked',
        `Sign-off cleared because content changed (${reason}). Re-approval required before export.`
      );
      return { ...prev, approved: false, signedAt: null };
    });
  };

  const handleLoadSample = (sampleId: string) => {
    const found = SAMPLE_CASES.find((c) => c.id === sampleId);
    if (!found) return;
    setActiveSampleId(found.id);
    setContext(found.context);
    setEntries(found.entries);
    setAnalysis(null);
    setAnalysisError(null);
    setBiasDecisions({});
    setSignOff(EMPTY_SIGN_OFF);
    setActiveStep('input');
    appendLog(
      'Input',
      'HRBP Session',
      'Loaded Sample Case',
      `${found.label} (${found.entries.length} responses). Previous draft cleared.`
    );
  };

  const handleAddEntry = () => {
    const newEntry: FeedbackEntry = {
      id: `row-${Date.now()}`,
      raterName: '',
      raterId: '',
      raterGroup: 'Peer',
      rating: 4,
      comment: '',
    };
    setEntries((prev) => [...prev, newEntry]);
    setActiveSampleId(null);
    appendLog('Input', 'HRBP Session', 'Added Rater Row', 'Appended blank Peer feedback row.');
  };

  const handleUpdateEntry = (id: string, patch: Partial<FeedbackEntry>) => {
    setEntries((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
    setActiveSampleId(null);
  };

  const handleDeleteEntry = (id: string) => {
    setEntries((prev) => prev.filter((row) => row.id !== id));
    setActiveSampleId(null);
    appendLog('Input', 'HRBP Session', 'Deleted Rater Row', 'Removed a feedback entry from intake.');
  };

  const handleImportEntries = (
    imported: FeedbackEntry[],
    sourceLabel: string,
    contextPatch?: Partial<EmployeeContext>
  ) => {
    if (contextPatch) {
      setContext((prev) => ({
        ...prev,
        ...contextPatch,
      }));
    }
    setEntries(imported);
    setActiveSampleId(null);
    setAnalysis(null);
    setAnalysisError(null);
    setBiasDecisions({});
    setSignOff(EMPTY_SIGN_OFF);
    appendLog(
      'Input',
      'HRBP Session',
      'Imported Feedback',
      `Loaded ${imported.length} rows via ${sourceLabel}.`
    );
  };

  const handleRunAnalysis = async () => {
    const validEntries = privacyResult.maskedEntries.filter(
      (e) => e.maskedComment.trim().length > 0
    );
    if (validEntries.length === 0) {
      setAnalysisError('Please enter at least one feedback comment before running synthesis.');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError(null);
    setSignOff(EMPTY_SIGN_OFF);

    appendLog(
      'Privacy',
      'Privacy Shield',
      'Payload Masked & Transmitted',
      `${privacyResult.totalRedactions} PII items redacted${
        privacyResult.kAnonymityActive ? ' · k-Anonymity (<3) rollup applied' : ''
      }. Sending ${validEntries.length} anonymized entries to Gemini.`
    );

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          employeeToken: privacyResult.employeeToken,
          roleTitle: privacyResult.roleTitle,
          department: privacyResult.department,
          companyContext: privacyResult.companyContext,
          reviewCycle: privacyResult.reviewCycle,
          kAnonymityActive: privacyResult.kAnonymityActive,
          kAnonymitySummary: privacyResult.kAnonymitySummary,
          maskedEntries: validEntries.map((m) => ({
            id: m.id,
            raterToken: m.raterToken,
            effectiveGroup: m.effectiveGroup,
            rating: m.rating,
            maskedComment: m.maskedComment,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || `Request failed with status ${response.status}`);
      }

      const result = data.analysis as AnalysisResult;
      setAnalysis(result);
      const initialDecisions: Record<string, BiasDecision> = {};
      for (const flag of result.biasAudit) {
        initialDecisions[flag.id] = 'pending';
      }
      setBiasDecisions(initialDecisions);
      setActiveStep('synthesis');

      const usedGroq = typeof data.modelUsed === 'string' && data.modelUsed.startsWith('groq:');
      appendLog(
        'Synthesis',
        usedGroq ? 'Groq Fallback Engine' : 'Gemini Analysis Engine',
        'Draft Synthesis Generated',
        `Objectivity ${result.metrics.objectivityScore}% · Alignment ${result.metrics.raterAlignmentIndex}% · ${result.biasAudit.length} bias flags · ${result.poshAlerts.length} POSH quarantine alerts.`
      );

      if (result.poshAlerts.length > 0) {
        appendLog(
          'POSH Escalation',
          'Safety Guardrail',
          'POSH Alert Quarantined',
          `${result.poshAlerts.length} workplace safety/hostility item(s) isolated in HR-Only Escalation Card and excluded from employee IDP.`
        );
      }
    } catch (err: unknown) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      const message = isAbort
        ? 'Analysis timed out after 90 seconds due to high demand. Please click Run AI Synthesis again.'
        : err instanceof Error
          ? err.message
          : 'Unexpected error while analyzing feedback.';
      setAnalysisError(message);
      appendLog('Synthesis', 'System', 'Synthesis Failed', message);
    } finally {
      window.clearTimeout(timeoutId);
      setIsAnalyzing(false);
    }
  };

  const handleDecideBias = (biasId: string, decision: BiasDecision) => {
    setBiasDecisions((prev) => ({ ...prev, [biasId]: decision }));
    const target = analysis?.biasAudit.find((b) => b.id === biasId);
    if (target) {
      appendLog(
        'Bias Review',
        signOff.reviewerName.trim() || 'Reviewing HRBP',
        decision === 'accepted' ? 'Accepted Neutral Rewrite' : 'Dismissed Bias Flag',
        `${target.biasType} (${target.raterToken})`
      );
    }
    resetSignOffIfApproved('bias review decision changed');
  };

  const handleUpdateStrength = (id: string, patch: Partial<SynthesizedTheme>) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        consensusStrengths: prev.consensusStrengths.map((s) =>
          s.id === id ? { ...s, ...patch } : s
        ),
      };
    });
    appendLog(
      'IDP Edit',
      signOff.reviewerName.trim() || 'Reviewing HRBP',
      'Edited Consensus Strength',
      patch.theme || 'Updated strength narrative'
    );
    resetSignOffIfApproved('consensus strength edited');
  };

  const handleUpdateBlindSpot = (id: string, patch: Partial<BlindSpotTheme>) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        blindSpots: prev.blindSpots.map((b) => (b.id === id ? { ...b, ...patch } : b)),
      };
    });
    appendLog(
      'IDP Edit',
      signOff.reviewerName.trim() || 'Reviewing HRBP',
      'Edited Blind Spot',
      patch.theme || 'Updated blind spot narrative'
    );
    resetSignOffIfApproved('blind spot edited');
  };

  const handleUpdateIdpPlan = (nextPlan: IdpPlan, logDetail: string) => {
    setAnalysis((prev) => (prev ? { ...prev, idpPlan: nextPlan } : prev));
    appendLog(
      'IDP Edit',
      signOff.reviewerName.trim() || 'Reviewing HRBP',
      'Modified 30-60-90 IDP',
      logDetail
    );
    resetSignOffIfApproved('IDP milestone edited');
  };

  const handleUpdateCoachingBrief = (nextBrief: CoachingBrief, logDetail: string) => {
    setAnalysis((prev) => (prev ? { ...prev, coachingBrief: nextBrief } : prev));
    appendLog(
      'IDP Edit',
      signOff.reviewerName.trim() || 'Reviewing HRBP',
      'Modified 1:1 Coaching Brief',
      logDetail
    );
    resetSignOffIfApproved('1:1 coaching brief edited');
  };

  const handleApproveSignOff = () => {
    const signedAt = new Date().toISOString();
    setSignOff((prev) => ({
      ...prev,
      approved: true,
      signedAt,
    }));
    appendLog(
      'Sign-Off',
      `${signOff.reviewerName.trim()} (${signOff.reviewerDesignation.trim()})`,
      'Approved & Signed Off',
      `Attested DPDP developmental-only use${
        analysis && analysis.poshAlerts.length > 0
          ? ' and confirmed separate HR/IC routing for quarantined POSH alert(s)'
          : ''
      }. Final exports unlocked.`
    );
  };

  const handleRevokeSignOff = () => {
    setSignOff((prev) => ({ ...prev, approved: false, signedAt: null }));
    appendLog(
      'Sign-Off',
      signOff.reviewerName.trim() || 'Reviewing HRBP',
      'Re-Opened Draft',
      'Unlocked draft for further edits; final export re-locked.'
    );
  };

  const handlePrintFinal = () => {
    if (!signOff.approved || !analysis) return;
    appendLog(
      'Sign-Off',
      signOff.reviewerName.trim(),
      'Printed Final Brief',
      'Triggered print-ready Human-Signed 30-60-90 Day IDP & 1:1 Coaching Brief.'
    );
    window.print();
  };

  const handleExportMarkdown = () => {
    if (!signOff.approved || !analysis) return;
    const mdLines = [
      `# Performance Feedback Synthesizer by Prapti and Shrusti — Human-Signed 30-60-90 Day IDP & 1:1 Brief`,
      ``,
      `- **Subject Token:** ${privacyResult.employeeToken}`,
      `- **Role:** ${privacyResult.roleTitle} (${privacyResult.department})`,
      `- **Review Cycle:** ${privacyResult.reviewCycle}`,
      `- **Approved By:** ${signOff.reviewerName} (${signOff.reviewerDesignation})`,
      `- **Signed At:** ${signOff.signedAt}`,
      `- **DPDP Act (2023) Notice:** Strictly an advisory developmental plan—never an automated rating, increment decision, bell-curve ranking, or PIP trigger.`,
      ``,
      `## Developmental Summary`,
      analysis.executiveSummary,
      ``,
      `## Consensus Strengths`,
      ...analysis.consensusStrengths.map(
        (s) => `- **${s.theme}** (${s.raterCount} raters): ${s.summary}`
      ),
      ``,
      `## Key Developmental Blind Spots`,
      ...analysis.blindSpots.map(
        (b) => `- **${b.theme}** (${b.raterCount} raters): ${b.summary}`
      ),
      ``,
      `## 30-60-90 Day Development Plan`,
      `**90-Day Focus Goal:** ${analysis.idpPlan.focusGoal}`,
      ``,
      `### Days 1–30`,
      ...analysis.idpPlan.days30.map(
        (a) =>
          `- **${a.actionTitle}** [${a.modality} · Owner: ${a.owner}]: ${a.description} — *Success Checkpoint:* ${a.successCheckpoint}`
      ),
      ``,
      `### Days 31–60`,
      ...analysis.idpPlan.days60.map(
        (a) =>
          `- **${a.actionTitle}** [${a.modality} · Owner: ${a.owner}]: ${a.description} — *Success Checkpoint:* ${a.successCheckpoint}`
      ),
      ``,
      `### Days 61–90`,
      ...analysis.idpPlan.days90.map(
        (a) =>
          `- **${a.actionTitle}** [${a.modality} · Owner: ${a.owner}]: ${a.description} — *Success Checkpoint:* ${a.successCheckpoint}`
      ),
      ``,
      `## Manager 1:1 Coaching Conversation Guide`,
      `**Opening Script:** "${analysis.coachingBrief.openingScript}"`,
      ``,
      `### Coaching Questions`,
      ...analysis.coachingBrief.coachingQuestions.map(
        (q, i) => `${i + 1}. **${q.question}** *(Intent: ${q.intent})*`
      ),
      ``,
      `### Constructive Framing Tips`,
      ...analysis.coachingBrief.constructiveFramingTips.map((t) => `- ${t}`),
    ].join('\n');

    const blob = new Blob([mdLines], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `human_signed_idp_${privacyResult.roleTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.md`;
    a.click();
    URL.revokeObjectURL(url);

    appendLog(
      'Sign-Off',
      signOff.reviewerName.trim(),
      'Exported Final IDP (.md)',
      'Downloaded human-signed developmental brief (POSH alerts excluded).'
    );
  };

  const handleCopyCoachingGuide = async (): Promise<boolean> => {
    if (!signOff.approved || !analysis) return false;
    const text = [
      `MANAGER 1:1 COACHING BRIEF — ${privacyResult.roleTitle} (${privacyResult.employeeToken})`,
      `Approved by ${signOff.reviewerName} (${signOff.reviewerDesignation})`,
      ``,
      `OPENING SCRIPT:`,
      `"${analysis.coachingBrief.openingScript}"`,
      ``,
      `COACHING QUESTIONS:`,
      ...analysis.coachingBrief.coachingQuestions.map(
        (q, i) => `${i + 1}. ${q.question} (Intent: ${q.intent})`
      ),
      ``,
      `CONSTRUCTIVE FRAMING TIPS:`,
      ...analysis.coachingBrief.constructiveFramingTips.map((t) => `- ${t}`),
      ``,
      `AVOID IN THIS 1:1:`,
      ...analysis.coachingBrief.thingsToAvoid.map((t) => `- ${t}`),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      appendLog(
        'Sign-Off',
        signOff.reviewerName.trim(),
        'Copied 1:1 Coaching Guide',
        'Copied human-signed coaching guide to clipboard.'
      );
      return true;
    } catch {
      return false;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F2540]">
      <TopBar
        activeStep={activeStep}
        onSelectStep={(step) => {
          if (step !== 'input' && !analysis) return;
          setActiveStep(step);
        }}
        hasAnalysis={Boolean(analysis)}
        isAnalyzing={isAnalyzing}
        canRunAnalysis={entries.some((e) => e.comment.trim().length > 0)}
        signOff={signOff}
        onRunAnalysis={handleRunAnalysis}
        onPrintFinal={handlePrintFinal}
      />

      <main className="no-print flex-1 max-w-[1360px] w-full mx-auto px-6 py-8">
        {activeStep === 'input' && (
          <InputPrivacyStep
            context={context}
            entries={entries}
            activeSampleId={activeSampleId}
            privacyResult={privacyResult}
            isAnalyzing={isAnalyzing}
            analysisError={analysisError}
            onUpdateContext={setContext}
            onLoadSample={handleLoadSample}
            onAddEntry={handleAddEntry}
            onUpdateEntry={handleUpdateEntry}
            onDeleteEntry={handleDeleteEntry}
            onImportEntries={handleImportEntries}
            onRunAnalysis={handleRunAnalysis}
          />
        )}

        {activeStep === 'synthesis' && analysis && (
          <SynthesisBiasStep
            analysis={analysis}
            privacyResult={privacyResult}
            biasDecisions={biasDecisions}
            onDecideBias={handleDecideBias}
            onUpdateStrength={handleUpdateStrength}
            onUpdateBlindSpot={handleUpdateBlindSpot}
            onContinueToIdp={() => setActiveStep('idp')}
          />
        )}

        {activeStep === 'idp' && analysis && (
          <IdpCoachingStep
            idpPlan={analysis.idpPlan}
            coachingBrief={analysis.coachingBrief}
            privacyResult={privacyResult}
            poshAlertCount={analysis.poshAlerts.length}
            signOff={signOff}
            onUpdateIdpPlan={handleUpdateIdpPlan}
            onUpdateCoachingBrief={handleUpdateCoachingBrief}
            onProceedToSignOff={() => setActiveStep('signoff')}
          />
        )}

        {activeStep === 'signoff' && analysis && (
          <SignOffAuditStep
            analysis={analysis}
            privacyResult={privacyResult}
            biasDecisions={biasDecisions}
            auditLog={auditLog}
            signOff={signOff}
            onUpdateSignOffDraft={(patch) => setSignOff((prev) => ({ ...prev, ...patch }))}
            onApproveSignOff={handleApproveSignOff}
            onRevokeSignOff={handleRevokeSignOff}
            onPrintFinal={handlePrintFinal}
            onExportMarkdown={handleExportMarkdown}
            onCopyCoachingGuide={handleCopyCoachingGuide}
          />
        )}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="no-print border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1360px] mx-auto px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
          <span>
            Performance Feedback Synthesizer by Prapti and Shrusti · Explainable 360° Developmental Coaching Workspace
          </span>
          <div className="flex flex-wrap items-center gap-4">
            {downloadStatus && (
              <span className="text-[#0F766E] font-medium">{downloadStatus}</span>
            )}
            <button
              type="button"
              onClick={async () => {
                setDownloadStatus('Downloading PPT...');
                const res = await downloadVerifiedBinary(
                  '/api/download-deck',
                  'Performance_Feedback_Synthesizer_Pitch_Deck.pptx',
                  'application/vnd.openxmlformats-officedocument.presentationml.presentation'
                );
                setDownloadStatus(res.ok ? 'PPT downloaded' : res.error || 'Download failed');
                setTimeout(() => setDownloadStatus(null), 4000);
              }}
              className="font-medium text-[#0D9488] hover:text-[#0F766E] hover:underline whitespace-nowrap"
            >
              Download Project PPT (.pptx)
            </button>
            <button
              type="button"
              onClick={async () => {
                setDownloadStatus('Downloading Report...');
                const res = await downloadVerifiedBinary(
                  '/api/download-report',
                  'Performance_Feedback_Synthesizer_Project_Report.docx',
                  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                );
                setDownloadStatus(res.ok ? 'Report downloaded' : res.error || 'Download failed');
                setTimeout(() => setDownloadStatus(null), 4000);
              }}
              className="font-medium text-[#0F2540] hover:text-[#0D9488] hover:underline whitespace-nowrap"
            >
              Download Project Report (.docx)
            </button>
            <button
              type="button"
              onClick={() => setDocsModalOpen(true)}
              className="font-medium text-slate-600 hover:text-[#0F2540] hover:underline whitespace-nowrap"
            >
              View / Copy Report
            </button>
          </div>
        </div>
      </footer>

      <ProjectDocsModal open={docsModalOpen} onClose={() => setDocsModalOpen(false)} />

      {/* Dedicated Print-Only Executive Brief (only rendered when signed off) */}
      {analysis && signOff.approved && (
        <PrintableBrief
          analysis={analysis}
          privacyResult={privacyResult}
          signOff={signOff}
        />
      )}
    </div>
  );
}
