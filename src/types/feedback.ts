export type RaterGroup = 'Self' | 'Manager' | 'Peer' | 'Direct Report';

export type MaskedRaterGroup =
  | 'Self'
  | 'Manager'
  | 'Peer'
  | 'Direct Report'
  | 'Combined Colleagues';

export interface EmployeeContext {
  employeeName: string;
  employeeId: string;
  roleTitle: string;
  department: string;
  companyContext: string;
  reviewCycle: string;
}

export interface FeedbackEntry {
  id: string;
  raterName: string;
  raterId: string;
  raterGroup: RaterGroup;
  rating: number | null;
  comment: string;
}

export type RedactionCategory =
  | 'Employee Name / ID'
  | 'Rater Name / ID'
  | 'Email Address'
  | 'Phone Number'
  | 'Gender Pronoun / Honorific'
  | 'Age / DOB'
  | 'Institute / College Brand'
  | 'Medical / Health / Leave'
  | 'Salary / CTC';

export interface RedactionRecord {
  id: string;
  feedbackId: string;
  raterToken: string;
  category: RedactionCategory;
  originalSnippet: string;
  replacementToken: string;
}

export interface MaskedFeedbackEntry {
  id: string;
  raterToken: string;
  originalGroup: RaterGroup;
  effectiveGroup: MaskedRaterGroup;
  kAnonymityRolledUp: boolean;
  rating: number | null;
  maskedComment: string;
  redactionCount: number;
}

export interface PrivacyShieldResult {
  employeeToken: string;
  roleTitle: string;
  department: string;
  companyContext: string;
  reviewCycle: string;
  maskedEntries: MaskedFeedbackEntry[];
  redactions: RedactionRecord[];
  categoryCounts: Record<RedactionCategory, number>;
  totalRedactions: number;
  kAnonymityActive: boolean;
  kAnonymitySummary: string | null;
  groupCountsRaw: Record<RaterGroup, number>;
  groupCountsEffective: Record<MaskedRaterGroup, number>;
  lowSampleWarning: string | null;
}

export interface EvidenceQuote {
  raterToken: string;
  raterGroup: string;
  quote: string;
}

export interface SynthesizedTheme {
  id: string;
  theme: string;
  summary: string;
  raterGroups: string[];
  raterCount: number;
  evidenceQuotes: EvidenceQuote[];
}

export interface BlindSpotTheme extends SynthesizedTheme {
  selfVsOthersNote: string;
}

export interface DivergenceGap {
  id: string;
  comparisonLabel: string;
  dimension: string;
  groupAPerspective: string;
  groupBPerspective: string;
  coachingImplication: string;
  evidenceQuotes: EvidenceQuote[];
}

export type BiasType =
  | 'Trait Label'
  | 'Recency Bias'
  | 'Single-Rater Outlier'
  | 'Gendered/Subjective Framing'
  | 'Hedged Upward Feedback';

export type BiasDecision = 'pending' | 'accepted' | 'dismissed';

export interface BiasAuditItem {
  id: string;
  raterToken: string;
  raterGroup: string;
  biasType: BiasType;
  severity: 'High' | 'Medium' | 'Low';
  originalExcerpt: string;
  explanation: string;
  neutralRewrite: string;
}

export interface PoshAlertItem {
  id: string;
  raterToken: string;
  category: string;
  severity: 'Critical' | 'High';
  redactedExcerpt: string;
  rationale: string;
  recommendedHrAction: string;
}

export type DevelopmentModality =
  | 'On-the-Job Stretch'
  | 'Internal Mentoring'
  | 'Micro-Learning'
  | 'Peer Shadowing';

export interface IdpActionItem {
  id: string;
  actionTitle: string;
  description: string;
  modality: DevelopmentModality;
  owner: string;
  successCheckpoint: string;
}

export interface IdpPlan {
  focusGoal: string;
  days30: IdpActionItem[];
  days60: IdpActionItem[];
  days90: IdpActionItem[];
}

export interface CoachingQuestion {
  id: string;
  question: string;
  intent: string;
}

export interface CoachingBrief {
  openingScript: string;
  coachingQuestions: CoachingQuestion[];
  constructiveFramingTips: string[];
  thingsToAvoid: string[];
}

export interface AnalysisMetrics {
  objectivityScore: number;
  objectivityRationale: string;
  raterAlignmentIndex: number;
  alignmentLabel: string;
  hedgedFeedbackCount: number;
  biasFlagsCount: number;
  poshAlertCount: number;
}

export interface AnalysisResult {
  generatedAt: string;
  executiveSummary: string;
  metrics: AnalysisMetrics;
  consensusStrengths: SynthesizedTheme[];
  blindSpots: BlindSpotTheme[];
  divergenceGaps: DivergenceGap[];
  biasAudit: BiasAuditItem[];
  poshAlerts: PoshAlertItem[];
  idpPlan: IdpPlan;
  coachingBrief: CoachingBrief;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  category: 'Input' | 'Privacy' | 'Synthesis' | 'Bias Review' | 'IDP Edit' | 'POSH Escalation' | 'Sign-Off';
  action: string;
  detail: string;
}

export interface HrbpSignOff {
  approved: boolean;
  reviewerName: string;
  reviewerDesignation: string;
  poshRoutedConfirmed: boolean;
  advisoryAttestationConfirmed: boolean;
  signedAt: string | null;
}

export type WorkflowStep = 'input' | 'synthesis' | 'idp' | 'signoff';
