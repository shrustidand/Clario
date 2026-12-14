import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Download,
  Eye,
  FileSpreadsheet,
  Loader2,
  Lock,
  Plus,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import { SAMPLE_CASES } from '../data/sampleCases.ts';
import { parseFeedbackImport, type ImportedEmployeeBatch } from '../lib/csvParser.ts';
import type {
  EmployeeContext,
  FeedbackEntry,
  PrivacyShieldResult,
  RaterGroup,
  RedactionCategory,
} from '../types/feedback.ts';

interface InputPrivacyStepProps {
  context: EmployeeContext;
  entries: FeedbackEntry[];
  activeSampleId: string | null;
  privacyResult: PrivacyShieldResult;
  isAnalyzing: boolean;
  analysisError: string | null;
  onUpdateContext: (next: EmployeeContext) => void;
  onLoadSample: (sampleId: string) => void;
  onAddEntry: () => void;
  onUpdateEntry: (id: string, patch: Partial<FeedbackEntry>) => void;
  onDeleteEntry: (id: string) => void;
  onImportEntries: (
    entries: FeedbackEntry[],
    sourceLabel: string,
    contextPatch?: Partial<EmployeeContext>
  ) => void;
  onRunAnalysis: () => void;
}

const RATER_GROUPS: RaterGroup[] = ['Self', 'Manager', 'Peer', 'Direct Report'];

type PreviewMode = 'raw' | 'split' | 'masked';

const TOKEN_REGEX =
  /(\[(?:EMPLOYEE_01|SELF_01|MANAGER_\d+|PEER_[A-Z]+|REPORT_[A-Z]+|COMBINED_COLLEAGUES_[A-Z]+|COLLEAGUE_[A-Z]+|EMAIL_REDACTED|PHONE_REDACTED|THEY\/THEM|AGE_REDACTED|INSTITUTE_REDACTED|MEDICAL_NOTE_REDACTED|COMP_REDACTED)\])/g;

function HighlightedMaskedText({ text }: { text: string }) {
  const parts = text.split(TOKEN_REGEX);
  return (
    <span className="leading-relaxed text-slate-800">
      {parts.map((part, idx) =>
        part.startsWith('[') && part.endsWith(']') ? (
          <code
            key={idx}
            className="font-mono text-[12px] px-1 py-0.5 mx-0.5 bg-[#0D9488]/10 text-[#0F766E] rounded font-medium"
          >
            {part}
          </code>
        ) : (
          <span key={idx}>{part}</span>
        )
      )}
    </span>
  );
}

export function InputPrivacyStep({
  context,
  entries,
  activeSampleId,
  privacyResult,
  isAnalyzing,
  analysisError,
  onUpdateContext,
  onLoadSample,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onImportEntries,
  onRunAnalysis,
}: InputPrivacyStepProps) {
  const [previewMode, setPreviewMode] = useState<PreviewMode>('split');
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [uploadedBatches, setUploadedBatches] = useState<ImportedEmployeeBatch[]>([]);
  const [activeBatchKey, setActiveBatchKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const applyBatch = (batch: ImportedEmployeeBatch, sourceLabel: string) => {
    setActiveBatchKey(batch.key);
    onImportEntries(batch.entries, `${sourceLabel} — ${batch.employeeName}`, {
      employeeName: batch.employeeName,
      employeeId: batch.employeeId || context.employeeId,
      roleTitle: batch.roleTitle || context.roleTitle,
      department: batch.department || context.department,
      companyContext: batch.companyContext || context.companyContext,
      reviewCycle: batch.reviewCycle || context.reviewCycle,
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const { entries: parsed, warnings, employeeBatches } = parseFeedbackImport(text);
    if (employeeBatches.length > 0) {
      setUploadedBatches(employeeBatches);
      applyBatch(employeeBatches[0], `CSV upload (${file.name})`);
      const totalRows = employeeBatches.reduce((sum, b) => sum + b.entries.length, 0);
      setImportFeedback(
        employeeBatches.length > 1
          ? `Imported ${totalRows} rows across ${employeeBatches.length} employees from ${file.name}. Use the employee switcher below to review each person.`
          : `Imported ${totalRows} feedback rows for ${employeeBatches[0].employeeName} from ${file.name}.`
      );
      setShowImportPanel(false);
    } else if (parsed.length > 0) {
      setUploadedBatches([]);
      setActiveBatchKey(null);
      onImportEntries(parsed, `CSV upload (${file.name})`);
      setImportFeedback(
        `Imported ${parsed.length} feedback rows from ${file.name}.${warnings.length ? ` ${warnings[0]}` : ''}`
      );
      setShowImportPanel(false);
    } else {
      setImportFeedback(warnings[0] || 'Could not parse any valid rows from the uploaded file.');
    }
    e.target.value = '';
  };

  const handlePasteImport = () => {
    const { entries: parsed, warnings, employeeBatches } = parseFeedbackImport(pasteText);
    if (employeeBatches.length > 0) {
      setUploadedBatches(employeeBatches);
      applyBatch(employeeBatches[0], 'Raw CSV paste');
      setPasteText('');
      const totalRows = employeeBatches.reduce((sum, b) => sum + b.entries.length, 0);
      setImportFeedback(
        employeeBatches.length > 1
          ? `Imported ${totalRows} rows across ${employeeBatches.length} employees. Use the switcher below to select an employee.`
          : `Imported ${totalRows} feedback rows for ${employeeBatches[0].employeeName}.`
      );
      setShowImportPanel(false);
    } else if (parsed.length > 0) {
      setUploadedBatches([]);
      setActiveBatchKey(null);
      onImportEntries(parsed, 'Raw text / CSV paste');
      setPasteText('');
      setImportFeedback(
        `Imported ${parsed.length} feedback rows.${warnings.length ? ` ${warnings[0]}` : ''}`
      );
      setShowImportPanel(false);
    } else {
      setImportFeedback(
        warnings[0] || 'Please paste rows formatted as: rater_group, rating, comment'
      );
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const res = await fetch('/api/download-sample-csv', {
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Download failed');
      const text = await res.text();
      if (!text.startsWith('employee_name,')) throw new Error('Invalid CSV response');
      const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sample_360_multi_employee_test.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      const fallback = [
        'rater_group,rating,comment',
        'Self,4,"Led Q3 deployment and mentored two junior engineers on API design."',
        'Manager,3,"Strong technical execution; needs clearer sprint delegation and proactive risk updates."',
        'Peer,4,"Collaborative on cross-team architecture reviews and dependable during release weeks."',
        'Direct Report,3,"Sir is very supportive during debugging, though PR approvals often happen late on Fridays."',
      ].join('\n');
      const blob = new Blob([fallback], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '360_feedback_template.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }
  };

  const activeRedactionCategories = (
    Object.entries(privacyResult.categoryCounts) as [RedactionCategory, number][]
  ).filter(([, count]) => count > 0);

  return (
    <div className="space-y-8">
      {/* Page Intro + One-Click Indian HR Test Cases */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#0D9488] tracking-wide mb-1.5">
              Step 1 · Human-in-the-Loop 360 Intake &amp; Pre-AI Privacy Shield
            </p>
            <h1 className="text-2xl font-bold text-[#0F2540] tracking-tight">
              Load 360° Feedback &amp; Inspect Deterministic PII Masking
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Test instantly with two realistic Indian mid-market HR scenarios or enter live feedback
              below. Every name, email, phone, gender pronoun, age, institute brand, medical note,
              and salary figure is stripped locally before any payload reaches Gemini.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowImportPanel((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#0F2540] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4 text-slate-500" />
              <span>CSV / Paste Import</span>
            </button>
            <button
              type="button"
              onClick={onAddEntry}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#0F2540] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 text-[#0D9488]" />
              <span>Add Rater Row</span>
            </button>
          </div>
        </div>

        {/* Two One-Click Sample Cases */}
        <div className="pt-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#0F2540]">
              Pre-Loaded Indian Enterprise Test Cases
            </h2>
            <span className="text-xs text-slate-500">
              One-click load with intentional PII, bias phrasing &amp; guardrails
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SAMPLE_CASES.map((sample) => {
              const isSelected = activeSampleId === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => onLoadSample(sample.id)}
                  className={`text-left p-4 rounded-lg border transition-colors ${
                    isSelected
                      ? 'border-[#0D9488] bg-[#0D9488]/[0.04]'
                      : 'border-slate-200 bg-[#F8FAFC] hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0F2540]">{sample.label}</span>
                    <span
                      className={`text-xs font-medium whitespace-nowrap ${
                        isSelected ? 'text-[#0D9488]' : 'text-slate-500'
                      }`}
                    >
                      {isSelected ? 'Loaded' : 'Load Sample Data'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{sample.subtitle}</p>
                  <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
                    {sample.highlights.join(' · ')}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Collapsible CSV Upload & Raw Text Paste Panel */}
        {showImportPanel && (
          <div className="mt-6 pt-6 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-[#0F2540]">
                  Import Feedback via CSV Upload or Raw Text Paste
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Accepts CSV columns <code className="font-mono text-slate-700">rater_group, rating, comment</code> or pipe-separated lines (<code className="font-mono text-slate-700">Peer | 4 | Strong partner</code>).
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>5-Employee Test CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0D9488] rounded-md hover:bg-[#0F766E] whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Choose CSV File</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            </div>

            <textarea
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              rows={4}
              placeholder={'rater_group,rating,comment\nManager,4,"Consistently meets client delivery milestones; can delegate earlier."\nDirect Report,3,"Sir is very helpful, though weekly sprint priorities arrive late."'}
              className="w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0D9488] focus:bg-white"
            />
            <div className="mt-3 flex items-center justify-between gap-4">
              <span className="text-xs text-slate-500">
                Imported rows replace current feedback table and immediately pass through the Privacy Shield.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowImportPanel(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handlePasteImport}
                  className="px-4 py-1.5 text-xs font-medium text-white bg-[#0F2540] rounded-md hover:bg-[#173558]"
                >
                  Parse &amp; Load Rows
                </button>
              </div>
            </div>
          </div>
        )}

        {importFeedback && (
          <div className="mt-4 px-4 py-2.5 rounded-lg bg-[#0D9488]/10 border border-[#0D9488]/25 text-xs text-[#0F766E] flex items-center justify-between">
            <span>{importFeedback}</span>
            <button
              type="button"
              onClick={() => setImportFeedback(null)}
              className="text-[#0F766E] font-medium hover:underline ml-4"
            >
              Dismiss
            </button>
          </div>
        )}

        {uploadedBatches.length > 1 && (
          <div className="mt-4 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Uploaded CSV Employee Roster ({uploadedBatches.length} Employees)
              </span>
              <span className="text-xs text-slate-500">
                Select an employee to run Privacy Shield &amp; AI Synthesis individually
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {uploadedBatches.map((batch) => {
                const isSelected = activeBatchKey === batch.key;
                return (
                  <button
                    key={batch.key}
                    type="button"
                    onClick={() => applyBatch(batch, 'Uploaded CSV')}
                    className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors ${
                      isSelected
                        ? 'border-[#0D9488] bg-[#0D9488]/5'
                        : 'border-slate-200 bg-[#F8FAFC] hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#0F2540] truncate">
                        {batch.employeeName}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 shrink-0">
                        {batch.entries.length} raters
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 truncate mt-0.5">
                      {batch.roleTitle || 'Role not specified'}
                      {batch.department ? ` · ${batch.department}` : ''}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Subject Context Profile */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F2540]">
              Employee Role &amp; Cycle Context
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Employee Name and ID are used locally to scrub mentions inside comments and are replaced by{' '}
              <code className="font-mono text-[#0F766E]">[EMPLOYEE_01]</code> before AI synthesis.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {entries.length} responses · Self {privacyResult.groupCountsRaw.Self} · Manager{' '}
            {privacyResult.groupCountsRaw.Manager} · Peer {privacyResult.groupCountsRaw.Peer} · Direct Report{' '}
            {privacyResult.groupCountsRaw['Direct Report']}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">
              Employee Name (Scrubbed Locally)
            </span>
            <input
              type="text"
              value={context.employeeName}
              onChange={(e) => onUpdateContext({ ...context, employeeName: e.target.value })}
              placeholder="e.g. Rohan Deshmukh"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-[#0F2540] focus:outline-none focus:border-[#0D9488]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">
              Employee ID (Scrubbed Locally)
            </span>
            <input
              type="text"
              value={context.employeeId}
              onChange={(e) => onUpdateContext({ ...context, employeeId: e.target.value })}
              placeholder="e.g. EMP-2041"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white text-[#0F2540] focus:outline-none focus:border-[#0D9488]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">Role Title</span>
            <input
              type="text"
              value={context.roleTitle}
              onChange={(e) => onUpdateContext({ ...context, roleTitle: e.target.value })}
              placeholder="e.g. Engineering Manager"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-[#0F2540] focus:outline-none focus:border-[#0D9488]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">Department</span>
            <input
              type="text"
              value={context.department}
              onChange={(e) => onUpdateContext({ ...context, department: e.target.value })}
              placeholder="e.g. Product Engineering"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-[#0F2540] focus:outline-none focus:border-[#0D9488]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">
              Enterprise Context
            </span>
            <input
              type="text"
              value={context.companyContext}
              onChange={(e) => onUpdateContext({ ...context, companyContext: e.target.value })}
              placeholder="e.g. Bengaluru SaaS, 650 employees"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-[#0F2540] focus:outline-none focus:border-[#0D9488]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">Review Cycle</span>
            <input
              type="text"
              value={context.reviewCycle}
              onChange={(e) => onUpdateContext({ ...context, reviewCycle: e.target.value })}
              placeholder="e.g. H2 FY 2025-26 Developmental 360"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-[#0F2540] focus:outline-none focus:border-[#0D9488]"
            />
          </label>
        </div>
      </section>

      {/* Mandatory Pre-AI Privacy Shield & Visible PII Masking Preview Toggle */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#0D9488]" />
              <h2 className="text-base font-semibold text-[#0F2540]">
                Pre-AI Privacy Shield &amp; PII Masking Preview
              </h2>
            </div>
            <p className="text-xs text-slate-600 mt-1 tabular-nums">
              <strong className="font-semibold text-[#0F2540]">
                {privacyResult.totalRedactions} PII items redacted
              </strong>
              <span className="mx-1.5 text-slate-400">·</span>
              <span>
                {privacyResult.kAnonymityActive
                  ? 'k-Anonymity (<3) rollup active'
                  : 'k-Anonymity (<3) threshold satisfied'}
              </span>
              <span className="mx-1.5 text-slate-400">·</span>
              <span>Only the Masked AI Payload is ever sent to Gemini</span>
            </p>
          </div>

          {/* Interactive View Mode Segmented Control */}
          <div
            role="group"
            aria-label="PII Masking Preview Mode"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto shrink-0"
          >
            <button
              type="button"
              onClick={() => setPreviewMode('raw')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                previewMode === 'raw'
                  ? 'bg-white text-[#0F2540] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2540]'
              }`}
            >
              Edit Raw Input
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('split')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                previewMode === 'split'
                  ? 'bg-white text-[#0F2540] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2540]'
              }`}
            >
              <Eye className="w-3.5 h-3.5 text-[#0D9488]" />
              <span>Side-by-Side Diff</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('masked')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                previewMode === 'masked'
                  ? 'bg-white text-[#0F2540] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2540]'
              }`}
            >
              <Lock className="w-3.5 h-3.5 text-[#0D9488]" />
              <span>Masked AI Payload</span>
            </button>
          </div>
        </div>

        {/* Live Redaction Counter Strip (clean unboxed metadata) */}
        <div className="px-6 py-3 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 tabular-nums">
          <span className="font-medium text-[#0F2540]">Redaction Summary:</span>
          {activeRedactionCategories.length === 0 ? (
            <span className="text-slate-500">No PII tokens detected yet.</span>
          ) : (
            activeRedactionCategories.map(([cat, count], idx) => (
              <span key={cat} className="inline-flex items-center gap-1.5">
                {idx > 0 && <span className="text-slate-300" aria-hidden="true">·</span>}
                <span>{cat}:</span>
                <strong className="font-mono font-medium text-[#0F766E]">{count}</strong>
              </span>
            ))
          )}
        </div>

        {/* k-Anonymity Notice when <3 Rule Triggers */}
        {privacyResult.kAnonymityActive && privacyResult.kAnonymitySummary && (
          <div className="px-6 py-3 bg-amber-50/80 border-b border-amber-200 flex items-start gap-2.5 text-xs text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Small-Group k-Anonymity Guard Active: </span>
              <span>{privacyResult.kAnonymitySummary}</span>
              {privacyResult.lowSampleWarning && (
                <p className="mt-1 text-amber-800">{privacyResult.lowSampleWarning}</p>
              )}
            </div>
          </div>
        )}

        {/* Feedback Rows List */}
        {entries.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-[#0F2540]">No feedback responses loaded yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Load one of the pre-built Indian enterprise cases above, upload a CSV, or add a rater row manually.
            </p>
            <button
              type="button"
              onClick={onAddEntry}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F2540] rounded-lg hover:bg-[#173558]"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Rater Response</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {entries.map((entry, idx) => {
              const masked = privacyResult.maskedEntries[idx];
              return (
                <div key={entry.id} className="p-5 hover:bg-slate-50/50 transition-colors">
                  {/* Row metadata header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-xs font-medium text-[#0F766E]">
                        {masked?.raterToken ?? '[RATER]'}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>

                      {previewMode !== 'masked' ? (
                        <>
                          <select
                            aria-label="Rater Group"
                            value={entry.raterGroup}
                            onChange={(e) =>
                              onUpdateEntry(entry.id, {
                                raterGroup: e.target.value as RaterGroup,
                              })
                            }
                            className="text-xs font-medium text-[#0F2540] bg-white border border-slate-300 rounded-md px-2.5 py-1 focus:outline-none focus:border-[#0D9488]"
                          >
                            {RATER_GROUPS.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>

                          <input
                            type="text"
                            aria-label="Rater Name (Scrubbed)"
                            value={entry.raterName}
                            onChange={(e) =>
                              onUpdateEntry(entry.id, { raterName: e.target.value })
                            }
                            placeholder="Rater name (optional, scrubbed)"
                            className="text-xs text-slate-700 bg-white border border-slate-300 rounded-md px-2.5 py-1 w-44 focus:outline-none focus:border-[#0D9488]"
                          />

                          <select
                            aria-label="Rating (1 to 5, optional)"
                            value={entry.rating ?? ''}
                            onChange={(e) =>
                              onUpdateEntry(entry.id, {
                                rating: e.target.value ? Number(e.target.value) : null,
                              })
                            }
                            className="text-xs font-mono text-slate-700 bg-white border border-slate-300 rounded-md px-2.5 py-1 focus:outline-none focus:border-[#0D9488] tabular-nums"
                          >
                            <option value="">No rating</option>
                            <option value="1">1 / 5</option>
                            <option value="2">2 / 5</option>
                            <option value="3">3 / 5</option>
                            <option value="4">4 / 5</option>
                            <option value="5">5 / 5</option>
                          </select>
                        </>
                      ) : (
                        <div className="flex items-center gap-2 text-xs text-slate-600 tabular-nums">
                          <span className="font-medium text-[#0F2540]">
                            {masked?.effectiveGroup}
                          </span>
                          {masked?.kAnonymityRolledUp && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="text-amber-700 font-medium">
                                Rolled up via k-anonymity
                              </span>
                            </>
                          )}
                          <span className="text-slate-300">·</span>
                          <span className="font-mono">
                            Rating: {entry.rating ? `${entry.rating}/5` : 'N/A'}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums">
                      {masked?.kAnonymityRolledUp && previewMode !== 'masked' && (
                        <span className="text-amber-700 font-medium">
                          Sent as {masked.effectiveGroup}
                        </span>
                      )}
                      <span>
                        {masked?.redactionCount ?? 0} redaction
                        {(masked?.redactionCount ?? 0) === 1 ? '' : 's'}
                      </span>
                      {previewMode !== 'masked' && (
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          aria-label="Remove feedback row"
                          className="p-1 text-slate-400 hover:text-red-600 transition-colors rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Comment Body: Raw / Split / Masked */}
                  {previewMode === 'raw' && (
                    <textarea
                      value={entry.comment}
                      onChange={(e) => onUpdateEntry(entry.id, { comment: e.target.value })}
                      rows={3}
                      placeholder="Enter open-text 360° feedback comment..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 leading-relaxed focus:outline-none focus:border-[#0D9488]"
                    />
                  )}

                  {previewMode === 'split' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div>
                        <span className="block text-[11px] font-medium text-slate-500 mb-1">
                          Raw Input (Editable · Never Sent to AI)
                        </span>
                        <textarea
                          value={entry.comment}
                          onChange={(e) => onUpdateEntry(entry.id, { comment: e.target.value })}
                          rows={4}
                          placeholder="Enter open-text 360° feedback comment..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 leading-relaxed focus:outline-none focus:border-[#0D9488]"
                        />
                      </div>
                      <div>
                        <span className="block text-[11px] font-medium text-[#0F766E] mb-1">
                          Masked AI Payload ({masked?.effectiveGroup} · Transmitted to Gemini)
                        </span>
                        <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm min-h-[106px]">
                          <HighlightedMaskedText text={masked?.maskedComment ?? ''} />
                        </div>
                      </div>
                    </div>
                  )}

                  {previewMode === 'masked' && (
                    <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-sm">
                      <HighlightedMaskedText text={masked?.maskedComment ?? ''} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom Primary CTA Bar */}
        <div className="p-6 bg-[#F8FAFC] border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="text-xs text-slate-600 leading-relaxed">
            <p className="font-medium text-[#0F2540]">
              Ready to synthesize {privacyResult.maskedEntries.length} anonymized responses for{' '}
              <span className="font-mono text-[#0F766E]">{privacyResult.employeeToken}</span> (
              {privacyResult.roleTitle})
            </p>
            <p className="text-slate-500 mt-0.5">
              Server-side Gemini endpoint applies a second verification scrub and computes dynamic
              themes, bias audits, POSH screening, and a 30-60-90 day IDP.
            </p>
          </div>

          <button
            type="button"
            onClick={onRunAnalysis}
            disabled={entries.length === 0 || isAnalyzing}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0F2540] rounded-lg hover:bg-[#173558] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analyzing Masked Payload...</span>
              </>
            ) : (
              <>
                <span>Run AI Synthesis &amp; Bias Audit</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

        {analysisError && (
          <div className="px-6 py-3.5 bg-red-50 border-t border-red-200 text-xs text-red-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold">Synthesis Error: </strong>
              <span>{analysisError}</span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
