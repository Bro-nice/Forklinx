export type HorizonId = '30d' | '6m' | '2y';

export type Reversibility = 'reversible' | 'partial' | 'irreversible';

export type RiskTone = 'favorable' | 'caution' | 'critical';

export type ScenarioCategory = 'Career' | 'Strategy' | 'Conversation' | 'Relocation' | 'Personal';

export interface SensitivityVariable {
  id: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  description: string;
}

export interface NodeImpacts {
  upsideDelta: number;
  riskDelta: number;
  leverageDelta: number;
  energyDelta: number;
}

export interface GroundedSource {
  title?: string;
  url: string;
}

export interface ConsequenceNode {
  id: string;
  branchId: string;
  horizon: HorizonId;
  title: string;
  summary: string;
  secondOrderEffect: string;
  triggerCondition: string;
  baseProbability: number;
  reversibility: Reversibility;
  tone: RiskTone;
  impacts: NodeImpacts;
  variableWeights: Record<string, number>;
}

export interface PreMortemAudit {
  failureHeadline: string;
  rootCause: string;
  earlySignals: string[];
  exitPlan: string;
}

export interface DecisionBranch {
  id: string;
  label: string;
  stance: string;
  summary: string;
  nodes: ConsequenceNode[];
  preMortem: PreMortemAudit;
}

export interface StakeholderPersona {
  id: string;
  name: string;
  role: string;
  attitude: string;
  hiddenAgenda: string;
  openingLine: string;
  contextPrompt: string;
}

export interface Scenario {
  id: string;
  title: string;
  category: ScenarioCategory;
  dilemma: string;
  contextNotes: string;
  horizonLabel: string;
  coverImage?: string;
  isSeeded?: boolean;
  createdAt: string;
  variables: SensitivityVariable[];
  branches: DecisionBranch[];
  stakeholders: StakeholderPersona[];
  sources?: GroundedSource[];
}

export interface BranchMetrics {
  branchId: string;
  label: string;
  viabilityScore: number;
  reversibilityIndex: number;
  upsidePotential: number;
  downsideExposure: number;
  energyBalance: number;
  statusLabel: 'Favorable Trajectory' | 'Balanced Trade-Off' | 'Elevated Exposure';
  nodeProbabilities: Record<string, number>;
}

export interface RecommendationSummary {
  bestBranchId: string;
  bestBranchLabel: string;
  marginPoints: number;
  primaryDriverLabel: string;
}

export interface TacticalCoaching {
  clarity: number;
  leverage: number;
  rapport: number;
  critique: string;
  nextHint: string;
}

export interface RehearsalTurn {
  id: string;
  role: 'user' | 'stakeholder';
  text: string;
  emotionalState?: string;
  coaching?: TacticalCoaching;
  timestamp: string;
}

export interface TripwireItem {
  id: string;
  signal: string;
  checked: boolean;
}

export interface CalibrationEntry {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  branchId: string;
  branchLabel: string;
  predictedViability: number;
  checkpointDate: string;
  createdAt: string;
  status: 'active' | 'resolved';
  actualOutcomeScore?: number;
  reflection?: string;
  tripwires: TripwireItem[];
}

export interface CalibrationStats {
  totalCommitted: number;
  resolvedCount: number;
  tripwireCheckRate: number;
  meanAbsoluteError: number | null;
  optimismBias: number | null;
}

export interface ShareBriefPayload {
  version: 1;
  scenario: Scenario;
  sliderValues: Record<string, number>;
}
