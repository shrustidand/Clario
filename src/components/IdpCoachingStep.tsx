import { useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Edit3,
  Lock,
  MessageSquare,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  CoachingBrief,
  DevelopmentModality,
  HrbpSignOff,
  IdpActionItem,
  IdpPlan,
  PrivacyShieldResult,
} from '../types/feedback.ts';

interface IdpCoachingStepProps {
  idpPlan: IdpPlan;
  coachingBrief: CoachingBrief;
  privacyResult: PrivacyShieldResult;
  poshAlertCount: number;
  signOff: HrbpSignOff;
  onUpdateIdpPlan: (next: IdpPlan, logDetail: string) => void;
  onUpdateCoachingBrief: (next: CoachingBrief, logDetail: string) => void;
  onProceedToSignOff: () => void;
}

type HorizonKey = 'days30' | 'days60' | 'days90';

const HORIZONS: { key: HorizonKey; label: string; subtitle: string }[] = [
  {
    key: 'days30',
    label: 'Days 1–30 · Immediate Rhythm & Clarity',
    subtitle: 'Quick behavioral adjustments, cadence resets & low-friction habits',
  },
  {
    key: 'days60',
    label: 'Days 31–60 · Stretch Ownership & Practice',
    subtitle: 'On-the-job stretch tasks, internal mentoring & peer shadowing',
  },
  {
    key: 'days90',
    label: 'Days 61–90 · Sustained Habits & Checkpoints',
    subtitle: 'Observable leadership impact & lightweight pulse verification',
  },
];

const MODALITIES: DevelopmentModality[] = [
  'On-the-Job Stretch',
  'Internal Mentoring',
  'Micro-Learning',
  'Peer Shadowing',
];

export function IdpCoachingStep({
  idpPlan,
  coachingBrief,
  privacyResult,
  poshAlertCount,
  signOff,
  onUpdateIdpPlan,
  onUpdateCoachingBrief,
  onProceedToSignOff,
}: IdpCoachingStepProps) {
  const [editingActionId, setEditingActionId] = useState<string | null>(null);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(idpPlan.focusGoal);
  const [editingBrief, setEditingBrief] = useState(false);
  const [scriptDraft, setScriptDraft] = useState(coachingBrief.openingScript);

  const handleUpdateAction = (
    horizon: HorizonKey,
    actionId: string,
    patch: Partial<IdpActionItem>
  ) => {
    const nextList = idpPlan[horizon].map((item) =>
      item.id === actionId ? { ...item, ...patch } : item
    );
    onUpdateIdpPlan(
      { ...idpPlan, [horizon]: nextList },
      `Updated ${horizon.replace('days', '')}-day IDP milestone action`
    );
  };

  const handleAddAction = (horizon: HorizonKey) => {
    const newId = `custom-${horizon}-${Date.now()}`;
    const newItem: IdpActionItem = {
      id: newId,
      actionTitle: 'New Development Action',
      description: 'Define concrete on-the-job behavioral practice tailored to role context.',
      modality: 'On-the-Job Stretch',
      owner: 'Employee + Manager',
      successCheckpoint: 'Observable milestone verified in bi-weekly 1:1.',
    };
    onUpdateIdpPlan(
      { ...idpPlan, [horizon]: [...idpPlan[horizon], newItem] },
      `Added custom action to ${horizon.replace('days', '')}-day horizon`
    );
    setEditingActionId(newId);
  };

  const handleRemoveAction = (horizon: HorizonKey, actionId: string) => {
    onUpdateIdpPlan(
      {
        ...idpPlan,
        [horizon]: idpPlan[horizon].filter((item) => item.id !== actionId),
      },
      `Removed action from ${horizon.replace('days', '')}-day horizon`
    );
  };

  const handleSaveGoal = () => {
    onUpdateIdpPlan(
      { ...idpPlan, focusGoal: goalDraft.trim() || idpPlan.focusGoal },
      'Edited overarching 90-day focus development goal'
    );
    setEditingGoal(false);
  };

  const handleSaveBriefScript = () => {
    onUpdateCoachingBrief(
      { ...coachingBrief, openingScript: scriptDraft.trim() || coachingBrief.openingScript },
      'Edited Manager 1:1 coaching opening script'
    );
    setEditingBrief(false);
  };

  const handleUpdateQuestion = (qId: string, question: string) => {
    onUpdateCoachingBrief(
      {
        ...coachingBrief,
        coachingQuestions: coachingBrief.coachingQuestions.map((q) =>
          q.id === qId ? { ...q, question } : q
        ),
      },
      'Edited Manager 1:1 coaching question'
    );
  };

  return (
    <div className="space-y-8">
      {/* Header + Focus Goal */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-[#0D9488] tracking-wide mb-1.5">
              Step 3 · Editable 30-60-90 Day Development Plan &amp; 1:1 Coaching Brief
            </p>
            <h1 className="text-2xl font-bold text-[#0F2540] tracking-tight">
              Role-Tailored Growth Plan for {privacyResult.roleTitle}
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Practical Indian mid-market development levers—on-the-job stretch tasks, internal
              mentoring, peer shadowing, and micro-learning. Every action below is directly editable
              by the HRBP before sign-off.
            </p>
          </div>

          <div className="text-xs shrink-0 lg:text-right space-y-1">
            <p className="font-medium text-[#0F2540]">
              {signOff.approved ? (
                <span className="inline-flex items-center gap-1.5 text-[#0F766E]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approved by {signOff.reviewerName}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-amber-700">
                  <Lock className="w-3.5 h-3.5" />
                  <span>AI Advisory Draft — Export Locked Until Sign-Off</span>
                </span>
              )}
            </p>
            {poshAlertCount > 0 && (
              <p className="text-red-700 font-medium">
                {poshAlertCount} quarantined POSH alert excluded from this plan
              </p>
            )}
          </div>
        </div>

        {/* Overarching Focus Goal */}
        <div className="pt-5">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-xs font-semibold text-slate-500">
              90-Day Developmental Focus Goal
            </span>
            {!editingGoal && (
              <button
                type="button"
                onClick={() => {
                  setGoalDraft(idpPlan.focusGoal);
                  setEditingGoal(true);
                }}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#0F2540]"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Goal</span>
              </button>
            )}
          </div>

          {editingGoal ? (
            <div className="space-y-2.5">
              <textarea
                value={goalDraft}
                onChange={(e) => setGoalDraft(e.target.value)}
                rows={2}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0D9488]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingGoal(false)}
                  className="px-3 py-1 text-xs text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveGoal}
                  className="px-3 py-1 text-xs font-medium text-white bg-[#0D9488] rounded-md hover:bg-[#0F766E]"
                >
                  Save Goal
                </button>
              </div>
            </div>
          ) : (
            <p className="text-base font-medium text-[#0F2540] leading-relaxed">
              {idpPlan.focusGoal}
            </p>
          )}
        </div>
      </section>

      {/* 30 / 60 / 90 Day Milestones */}
      <div className="space-y-6">
        {HORIZONS.map((horizon) => {
          const actions = idpPlan[horizon.key];
          return (
            <section
              key={horizon.key}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <div className="px-6 py-4 bg-[#F8FAFC] border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <CalendarClock className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-base font-semibold text-[#0F2540]">{horizon.label}</h2>
                    <p className="text-xs text-slate-500">{horizon.subtitle}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleAddAction(horizon.key)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F2540] bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5 text-[#0D9488]" />
                  <span>Add Action</span>
                </button>
              </div>

              {actions.length === 0 ? (
                <div className="p-6 text-xs text-slate-500">
                  No milestones in this horizon yet. Click &ldquo;Add Action&rdquo; to add one.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {actions.map((action, idx) => {
                    const isEditing = editingActionId === action.id;
                    return (
                      <div key={action.id} className="p-6">
                        {isEditing ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                              <label className="md:col-span-2 block">
                                <span className="block text-[11px] font-medium text-slate-500 mb-1">
                                  Action Title
                                </span>
                                <input
                                  type="text"
                                  value={action.actionTitle}
                                  onChange={(e) =>
                                    handleUpdateAction(horizon.key, action.id, {
                                      actionTitle: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-1.5 text-sm font-medium border border-slate-300 rounded-md focus:outline-none focus:border-[#0D9488]"
                                />
                              </label>
                              <label className="block">
                                <span className="block text-[11px] font-medium text-slate-500 mb-1">
                                  Development Modality
                                </span>
                                <select
                                  value={action.modality}
                                  onChange={(e) =>
                                    handleUpdateAction(horizon.key, action.id, {
                                      modality: e.target.value as DevelopmentModality,
                                    })
                                  }
                                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0D9488]"
                                >
                                  {MODALITIES.map((m) => (
                                    <option key={m} value={m}>
                                      {m}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            </div>

                            <label className="block">
                              <span className="block text-[11px] font-medium text-slate-500 mb-1">
                                Action Description
                              </span>
                              <textarea
                                value={action.description}
                                onChange={(e) =>
                                  handleUpdateAction(horizon.key, action.id, {
                                    description: e.target.value,
                                  })
                                }
                                rows={2}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0D9488]"
                              />
                            </label>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <label className="block">
                                <span className="block text-[11px] font-medium text-slate-500 mb-1">
                                  Owner / Support Partner
                                </span>
                                <input
                                  type="text"
                                  value={action.owner}
                                  onChange={(e) =>
                                    handleUpdateAction(horizon.key, action.id, {
                                      owner: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0D9488]"
                                />
                              </label>
                              <label className="block">
                                <span className="block text-[11px] font-medium text-slate-500 mb-1">
                                  Observable Success Checkpoint
                                </span>
                                <input
                                  type="text"
                                  value={action.successCheckpoint}
                                  onChange={(e) =>
                                    handleUpdateAction(horizon.key, action.id, {
                                      successCheckpoint: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0D9488]"
                                />
                              </label>
                            </div>

                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => setEditingActionId(null)}
                                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#0D9488] rounded-md hover:bg-[#0F766E]"
                              >
                                Done Editing
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <h3 className="text-sm font-semibold text-[#0F2540]">
                                  0{idx + 1}. {action.actionTitle}
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  <span className="font-medium text-[#0F766E]">
                                    {action.modality}
                                  </span>
                                  <span className="mx-1.5 text-slate-300">·</span>
                                  <span>Owner: {action.owner}</span>
                                </p>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setEditingActionId(action.id)}
                                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#0F2540]"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveAction(horizon.key, action.id)}
                                  aria-label="Remove action"
                                  className="text-slate-400 hover:text-red-600 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <p className="text-sm text-slate-700 leading-relaxed">
                              {action.description}
                            </p>

                            <p className="text-xs text-slate-700 bg-[#F8FAFC] border border-slate-200/80 rounded-md px-3.5 py-2 leading-relaxed">
                              <strong className="font-semibold text-[#0F2540]">
                                Observable Success Checkpoint:{' '}
                              </strong>
                              {action.successCheckpoint}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Manager 1:1 Coaching Conversation Guide */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <MessageSquare className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-[#0F2540]">
                Manager 1:1 Coaching Conversation Guide
              </h2>
              <p className="text-xs text-slate-500">
                Psychologically safe opening script, open-ended coaching questions, and framing guardrails
              </p>
            </div>
          </div>
          {!editingBrief && (
            <button
              type="button"
              onClick={() => {
                setScriptDraft(coachingBrief.openingScript);
                setEditingBrief(true);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0F2540] whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Script</span>
            </button>
          )}
        </div>

        <div className="p-6 space-y-6">
          {/* Opening Script */}
          <div>
            <h3 className="text-xs font-semibold text-slate-500 mb-2">
              Recommended Opening Script
            </h3>
            {editingBrief ? (
              <div className="space-y-2.5">
                <textarea
                  value={scriptDraft}
                  onChange={(e) => setScriptDraft(e.target.value)}
                  rows={4}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0D9488]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingBrief(false)}
                    className="px-3 py-1 text-xs text-slate-600 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveBriefScript}
                    className="px-3 py-1 text-xs font-medium text-white bg-[#0D9488] rounded-md hover:bg-[#0F766E]"
                  >
                    Save Script
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#0F2540] bg-[#F8FAFC] border border-slate-200 rounded-lg p-4 leading-relaxed">
                &ldquo;{coachingBrief.openingScript}&rdquo;
              </p>
            )}
          </div>

          {/* 3 Coaching Questions */}
          <div>
            <h3 className="text-xs font-semibold text-slate-500 mb-3">
              Coaching Conversation Questions (Click to Edit)
            </h3>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
              {coachingBrief.coachingQuestions.map((q, idx) => (
                <div key={q.id} className="p-4 bg-white space-y-1.5">
                  <div className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#0F766E] mt-1">
                      Q{idx + 1}
                    </span>
                    <input
                      type="text"
                      value={q.question}
                      onChange={(e) => handleUpdateQuestion(q.id, e.target.value)}
                      className="w-full text-sm font-medium text-[#0F2540] bg-transparent border-b border-transparent hover:border-slate-300 focus:border-[#0D9488] focus:outline-none pb-0.5"
                    />
                  </div>
                  <p className="text-xs text-slate-500 pl-7">
                    <strong className="font-medium text-slate-600">Coaching Intent:</strong>{' '}
                    {q.intent}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Framing Tips & Guardrails */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-xs font-semibold text-[#0F766E] mb-2.5">
                Constructive Framing Tips
              </h3>
              <ul className="space-y-2 text-sm text-slate-700 leading-relaxed list-disc pl-5">
                {coachingBrief.constructiveFramingTips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-amber-800 mb-2.5">
                Guardrails — What to Avoid in This 1:1
              </h3>
              <ul className="space-y-2 text-sm text-slate-700 leading-relaxed list-disc pl-5">
                {coachingBrief.thingsToAvoid.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Footer CTA to Step 4 */}
        <div className="p-5 bg-[#F8FAFC] border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="text-xs text-slate-600">
            <strong className="font-semibold text-[#0F2540]">Human-in-the-Loop Gate:</strong>{' '}
            Complete HRBP verification and attestation in Step 4 to unlock Final IDP Export,
            Print Brief, and Copy Coaching Guide.
          </div>
          <button
            type="button"
            onClick={onProceedToSignOff}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F2540] rounded-lg hover:bg-[#173558] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Proceed to HRBP Sign-Off</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
