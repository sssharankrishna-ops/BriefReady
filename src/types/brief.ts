import { z } from 'zod';

export const RequirementStatusSchema = z.enum(['Confirmed', 'Unclear', 'Missing']);
export type RequirementStatus = z.infer<typeof RequirementStatusSchema>;

export const RequirementCategorySchema = z.enum([
  'Deliverable',
  'Feature',
  'Constraint',
  'Timeline',
  'Responsibility',
  'Content',
  'Budget',
  'Acceptance',
  'Scope',
]);
export type RequirementCategory = z.infer<typeof RequirementCategorySchema>;

export const PrioritySchema = z.enum(['P1', 'P2', 'P3']);
export type Priority = z.infer<typeof PrioritySchema>;

export const RiskSeveritySchema = z.enum(['High', 'Medium', 'Low']);
export type RiskSeverity = z.infer<typeof RiskSeveritySchema>;

export const RequirementItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  category: RequirementCategorySchema,
  status: RequirementStatusSchema,
  sourceQuote: z.string().nullable(),
  quoteStart: z.number().nullable(),
  quoteEnd: z.number().nullable(),
  evidenceVerified: z.boolean(),
  vagueTerms: z.array(z.string()),
  rationale: z.string(),
});
export type RequirementItem = z.infer<typeof RequirementItemSchema>;

export const VagueFlagSchema = z.object({
  id: z.string(),
  term: z.string(),
  phrase: z.string(),
  start: z.number(),
  end: z.number(),
  reason: z.string(),
  clarificationHint: z.string(),
});
export type VagueFlag = z.infer<typeof VagueFlagSchema>;

export const ContradictionSchema = z.object({
  id: z.string(),
  title: z.string(),
  explanation: z.string(),
  severity: RiskSeveritySchema,
  quoteA: z.string(),
  quoteB: z.string(),
  quoteAStart: z.number().nullable(),
  quoteAEnd: z.number().nullable(),
  quoteBStart: z.number().nullable(),
  quoteBEnd: z.number().nullable(),
  resolutionQuestion: z.string(),
});
export type Contradiction = z.infer<typeof ContradictionSchema>;

export const RiskItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  severity: RiskSeveritySchema,
  category: z.string(),
  description: z.string(),
  mitigation: z.string(),
  linkedIds: z.array(z.string()),
});
export type RiskItem = z.infer<typeof RiskItemSchema>;

export const ChecklistItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  status: z.enum(['Confirmed', 'To be confirmed']),
  sourceRef: z.string().nullable(),
  done: z.boolean(),
});
export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;

export const AcceptanceCriterionSchema = z.object({
  id: z.string(),
  requirementId: z.string(),
  requirementTitle: z.string(),
  given: z.string(),
  when: z.string(),
  then: z.string(),
  testScenarios: z.array(z.string()),
  sourceQuote: z.string(),
});
export type AcceptanceCriterion = z.infer<typeof AcceptanceCriterionSchema>;

export const ClientQuestionSchema = z.object({
  id: z.string(),
  priority: PrioritySchema,
  category: z.string(),
  question: z.string(),
  whyItMatters: z.string(),
  linkedIds: z.array(z.string()),
  selected: z.boolean(),
});
export type ClientQuestion = z.infer<typeof ClientQuestionSchema>;

export const EditableBriefSchema = z.object({
  projectTitle: z.string(),
  summary: z.string(),
  objective: z.string(),
  confirmedScope: z.array(z.string()),
  deliverablesSummary: z.string(),
  constraintsSummary: z.string(),
  timeline: z.string(),
  budget: z.string(),
  contentOwner: z.string(),
  stakeholders: z.string(),
  definitionOfDone: z.string(),
  openItemsSummary: z.string(),
  assumptionsGuardrail: z.string(),
});
export type EditableBrief = z.infer<typeof EditableBriefSchema>;

export const IntelligenceLayerMetricSchema = z.object({
  layer: z.string(),
  name: z.string(),
  findings: z.number(),
  summary: z.string(),
});
export type IntelligenceLayerMetric = z.infer<typeof IntelligenceLayerMetricSchema>;

export const AnalysisResultSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  engineMode: z.enum(['deterministic', 'hybrid-gemini', 'hybrid-openai']),
  engineNote: z.string(),
  aiWarning: z.string().nullable().optional(),
  originalRequest: z.string(),
  requirements: z.array(RequirementItemSchema),
  vagueFlags: z.array(VagueFlagSchema),
  contradictions: z.array(ContradictionSchema),
  risks: z.array(RiskItemSchema),
  checklist: z.array(ChecklistItemSchema),
  acceptanceCriteria: z.array(AcceptanceCriterionSchema),
  questions: z.array(ClientQuestionSchema),
  brief: EditableBriefSchema,
  clarityScore: z.number().min(0).max(100),
  clarityBreakdown: z.object({
    confirmedPoints: z.number(),
    missingPenalty: z.number(),
    vaguePenalty: z.number(),
    conflictPenalty: z.number(),
    explanation: z.string(),
  }),
  layers: z.array(IntelligenceLayerMetricSchema),
  metrics: z.object({
    totalExtracted: z.number(),
    confirmed: z.number(),
    unclear: z.number(),
    missing: z.number(),
    conflicts: z.number(),
    vagueCount: z.number(),
    risksCount: z.number(),
    unresolvedDecisions: z.number(),
  }),
});
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

export const ChangeItemSchema = z.object({
  id: z.string(),
  changeType: z.enum(['Added', 'Removed', 'Modified']),
  title: z.string(),
  previousQuote: z.string().nullable(),
  revisedQuote: z.string().nullable(),
  statusChange: z.string(),
  scopeImpact: z.enum(['High', 'Medium', 'Low']),
  impactNote: z.string(),
});
export type ChangeItem = z.infer<typeof ChangeItemSchema>;

export const ChangeImpactReportSchema = z.object({
  baselineSummary: z.string(),
  revisedSummary: z.string(),
  clarityBefore: z.number(),
  clarityAfter: z.number(),
  clarityDelta: z.number(),
  changes: z.array(ChangeItemSchema),
  newContradictions: z.array(ContradictionSchema),
  addedCount: z.number(),
  removedCount: z.number(),
  modifiedCount: z.number(),
  overallRisk: RiskSeveritySchema,
  recommendation: z.string(),
});
export type ChangeImpactReport = z.infer<typeof ChangeImpactReportSchema>;

export type WorkspaceTab =
  | 'overview'
  | 'evidence'
  | 'brief'
  | 'clarification'
  | 'impact'
  | 'dod'
  | 'exports';
