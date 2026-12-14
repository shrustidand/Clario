import { CheckCircle2, FileWarning, Loader2, Printer, ShieldCheck } from 'lucide-react';
import type { HrbpSignOff, WorkflowStep } from '../types/feedback.ts';

interface TopBarProps {
  activeStep: WorkflowStep;
  onSelectStep: (step: WorkflowStep) => void;
  hasAnalysis: boolean;
  isAnalyzing: boolean;
  canRunAnalysis: boolean;
  signOff: HrbpSignOff;
  onRunAnalysis: () => void;
  onPrintFinal: () => void;
}

const STEPS: { id: WorkflowStep; label: string }[] = [
  { id: 'input', label: '1. Input & Shield' },
  { id: 'synthesis', label: '2. Synthesis & Bias' },
  { id: 'idp', label: '3. 30-60-90 IDP' },
  { id: 'signoff', label: '4. Sign-Off & Audit' },
];

export function TopBar({
  activeStep,
  onSelectStep,
  hasAnalysis,
  isAnalyzing,
  canRunAnalysis,
  signOff,
  onRunAnalysis,
  onPrintFinal,
}: TopBarProps) {
  const renderPrimaryAction = () => {
    if (activeStep === 'input') {
      return (
        <button
          type="button"
          onClick={onRunAnalysis}
          disabled={!canRunAnalysis || isAnalyzing}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F2540] rounded-lg hover:bg-[#173558] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
        >
          {isAnalyzing && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{isAnalyzing ? 'Synthesizing...' : 'Run AI Synthesis'}</span>
        </button>
      );
    }

    if (activeStep === 'synthesis') {
      return (
        <button
          type="button"
          onClick={() => onSelectStep('idp')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F2540] rounded-lg hover:bg-[#173558] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
        >
          <span>Open 30-60-90 IDP</span>
        </button>
      );
    }

    if (activeStep === 'idp') {
      return (
        <button
          type="button"
          onClick={() => onSelectStep('signoff')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F2540] rounded-lg hover:bg-[#173558] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
        >
          <span>Review &amp; Sign Off</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={onPrintFinal}
        disabled={!signOff.approved}
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
      >
        <Printer className="w-4 h-4" />
        <span>Print Final Brief</span>
      </button>
    );
  };

  return (
    <div className="no-print">
      {/* Strict 3-zone executive top bar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onSelectStep('input')}
            className="text-sm sm:text-base font-bold tracking-tight text-[#0F2540] whitespace-nowrap truncate max-w-[65vw] lg:max-w-none shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0D9488]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Performance Feedback Synthesizer by Prapti and Shrusti
          </button>

          {/* Zone 2: 4-step workflow nav links */}
          <nav
            aria-label="Workflow Steps"
            className="hidden lg:flex items-center gap-7 h-full"
          >
            {STEPS.map((step) => {
              const isDisabled = step.id !== 'input' && !hasAnalysis;
              const isActive = activeStep === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => onSelectStep(step.id)}
                  className={`relative h-full inline-flex items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${
                    isActive
                      ? 'text-[#0F2540]'
                      : isDisabled
                        ? 'text-slate-400 cursor-not-allowed'
                        : 'text-slate-600 hover:text-[#0F2540]'
                  }`}
                >
                  <span>{step.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0D9488]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">{renderPrimaryAction()}</div>
        </div>

        {/* Mobile / tablet step strip */}
        <nav
          aria-label="Mobile Workflow Steps"
          className="lg:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto"
        >
          {STEPS.map((step) => {
            const isDisabled = step.id !== 'input' && !hasAnalysis;
            const isActive = activeStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                disabled={isDisabled}
                onClick={() => onSelectStep(step.id)}
                className={`py-1.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  isActive
                    ? 'text-[#0F2540] border-[#0D9488]'
                    : isDisabled
                      ? 'text-slate-400 border-transparent cursor-not-allowed'
                      : 'text-slate-600 border-transparent hover:text-[#0F2540]'
                }`}
              >
                {step.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* DPDP Act (2023) Advisory Banner + Document Approval Status */}
      <div className="bg-[#0F2540] text-slate-100 border-b border-[#173558]">
        <div className="max-w-[1360px] mx-auto px-6 py-2.5 flex flex-col md:flex-row md:items-center md:justify-between gap-2 text-xs">
          <div className="flex items-start md:items-center gap-2.5 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[#2DD4BF] shrink-0 mt-0.5 md:mt-0" />
            <p className="text-slate-200">
              <strong className="font-semibold text-white">DPDP Act (2023) Advisory:</strong>{' '}
              Outputs are strictly for developmental coaching and 30-60-90 day growth planning—never
              automated performance ratings, increments, bell-curve rankings, or PIP triggers.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-xs font-medium whitespace-nowrap">
            {signOff.approved ? (
              <span className="inline-flex items-center gap-1.5 text-[#5EEAD4]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  HRBP Approved &amp; Signed Off · {signOff.reviewerName}
                </span>
              </span>
            ) : hasAnalysis ? (
              <span className="inline-flex items-center gap-1.5 text-amber-300">
                <FileWarning className="w-3.5 h-3.5 shrink-0" />
                <span>AI Advisory Draft — Pending HRBP Review</span>
              </span>
            ) : (
              <span className="text-slate-300">
                Pre-AI Privacy Shield Active · Zero Raw PII Transmitted
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
